<!--<template>-->
<!--  <panel-->
<!--      :panelStyle="{-->
<!--      width: '200px',-->
<!--      pointerEvents: 'all',-->
<!--      backgroundColor: 'rgba(0,0,0,.2)',-->
<!--      color: '#fff',-->
<!--      position: 'absolute',-->
<!--      top: '100px',-->
<!--      left: '30px',-->
<!--    }"-->
<!--  >-->
<!--    <template #content>-->
<!--      <div style="padding: 30px">-->
<!--        <div class="tool-buttons">-->
<!--          <a-button-->
<!--              block-->
<!--              @click="loadPipelines"-->
<!--              class="tool-btn"-->
<!--              :loading="loading"-->
<!--          >-->
<!--            加载输电线路-->
<!--          </a-button>-->
<!--        </div>-->
<!--      </div>-->
<!--    </template>-->
<!--  </panel>-->
<!--</template>-->

<script setup>
import { ref, inject, onMounted, onUnmounted, nextTick } from "vue";
import * as Cesium from "cesium";
import panel from "@/components/panel.vue";
import axios from "axios";

const { viewer } = inject("$viewer_tile");
const loading = ref(false);

// 实体
const lineEntities = ref([]);
const monitorEntities = ref([]);
let billboardCollection = null; // 全局 billboard 集合
let clickHandler = null;
const activePopups = ref([]);
let popupIdCounter = 0;

const loadPipelines = async () => {
  if (!viewer) {
    alert("Cesium Viewer 未初始化");
    return;
  }

  loading.value = true;

  try {
    // 1. 清除旧数据
    lineEntities.value.forEach(e => viewer.entities.remove(e));
    monitorEntities.value.forEach(e => viewer.entities.remove(e));
    if (billboardCollection) {
      viewer.scene.primitives.remove(billboardCollection);
      billboardCollection = null;
    }
    activePopups.value = [];
    lineEntities.value = [];
    monitorEntities.value = [];

    if (clickHandler) {
      clickHandler.destroy();
      clickHandler = null;
    }

    const response = await axios.get("http://localhost:8888/3dtiles/dian1.json");
    const features = response.data.features;

    if (!viewer.terrainProvider.ready) {
      await viewer.terrainProvider.readyPromise;
    }

    for (const [index, feature] of features.entries()) {
      if (!feature.geometry?.coordinates?.length) continue;

      const coords = feature.geometry.coordinates;
      const props = feature.properties;

      // === 线路 ===
      const lineCarto = coords.map(([lon, lat]) => Cesium.Cartographic.fromDegrees(lon, lat, 0));
      const lineSampled = await Cesium.sampleTerrainMostDetailed(viewer.terrainProvider, lineCarto);
      const linePositions = lineSampled.map(pos =>
          Cesium.Cartesian3.fromRadians(pos.longitude, pos.latitude, pos.height + 45)
      );

      const lineEntity = viewer.entities.add({
        name: props.name,
        polyline: {
          positions: linePositions,
          width: 3,
          material: new Cesium.PolylineGlowMaterialProperty({
            glowPower: 0.3,
            color: getVoltageColor(props.voltage),
          }),
          clampToGround: false,
        },
        label: linePositions.length > 1 ? {
          text: `${props.voltage / 1000}kV`,
          font: 'bold 16px sans-serif',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          pixelOffset: new Cesium.Cartesian2(0, -20),
          position: linePositions[Math.floor(linePositions.length / 2)],
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        } : undefined,
        description: generateLineDescription(props),
      });
      lineEntities.value.push(lineEntity);

      // === 监测点 ===
      const numPoints = 8;
      const selectedIndices = [];
      while (selectedIndices.length < numPoints && coords.length > 1) {
        const idx = Math.floor(Math.random() * coords.length);
        if (!selectedIndices.includes(idx)) selectedIndices.push(idx);
      }

      for (let i = 0; i < selectedIndices.length; i++) {
        const idx = selectedIndices[i];
        const [lon, lat] = coords[idx];

        const offsetLon = (Math.random() - 0.5) * 0.003;
        const offsetLat = (Math.random() - 0.5) * 0.003;
        const pointLon = lon + offsetLon;
        const pointLat = lat + offsetLat;

        const pointCarto = Cesium.Cartographic.fromDegrees(pointLon, pointLat, 0);
        const pointSampled = await Cesium.sampleTerrainMostDetailed(viewer.terrainProvider, [pointCarto]);
        const height = pointSampled[0].height + 2;
        const position = Cesium.Cartesian3.fromDegrees(pointLon, pointLat, height);

        const monitorData = {
          id: `MON-${1000 + monitorEntities.value.length + 1}`,
          name: `监测点 ${monitorEntities.value.length + 1}`,
          line: props.name,
          voltage: props.voltage,
          temperature: (Math.random() * 20 + 25).toFixed(1) + '°C',
          humidity: (Math.random() * 40 + 40).toFixed(1) + '%',
          status: Math.random() > 0.2 ? '正常' : '告警',
          time: new Date().toLocaleString(),
          position: position,
        };

        const pointEntity = viewer.entities.add({
          position: position,
          point: {
            pixelSize: 14,
            color: monitorData.status === '正常' ? Cesium.Color.LIME : Cesium.Color.RED,
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 2,
          },
          label: {
            text: monitorData.id,
            font: 'bold 12px sans-serif',
            fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            pixelOffset: new Cesium.Cartesian2(0, -30),
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          },
          _monitorData: monitorData,
        });
        monitorEntities.value.push(pointEntity);
      }
    }

    // === 点击事件 ===
    clickHandler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    clickHandler.setInputAction((movement) => {
      const picked = viewer.scene.pick(movement.position);
      if (picked && picked.id && picked.id._monitorData) {
        const data = picked.id._monitorData;
        showPopup(data);
      } else {
        // 点击空白处关闭所有弹窗
        closeAllPopups();
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    viewer.flyTo([...lineEntities.value, ...monitorEntities.value], {
      duration: 3,
      offset: new Cesium.HeadingPitchRange(0, -0.5, 3000)
    });

    alert(`加载完成！点击绿色/红色小球查看监测信息。`);
  } catch (error) {
    console.error(error);
    alert("加载失败：" + error.message);
  } finally {
    loading.value = false;
  }
};

// 显示弹窗
function showPopup(data) {
  if (activePopups.value.some(p => p.data.id === data.id)) return;

  if (!billboardCollection) {
    billboardCollection = new Cesium.BillboardCollection();
    viewer.scene.primitives.add(billboardCollection);
  }

  const canvas = createPopupCanvas(data);
  const billboard = billboardCollection.add({
    position: Cesium.Cartesian3.clone(data.position),
    image: canvas,
    pixelOffset: new Cesium.Cartesian2(0, -120),
    verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
    disableDepthTestDistance: Number.POSITIVE_INFINITY,
  });

  const id = ++popupIdCounter;
  activePopups.value.push({ id, data, billboard });
}

// 创建弹窗画布
function createPopupCanvas(data) {
  const canvas = document.createElement('canvas');
  canvas.width = 280;
  canvas.height = 200;
  const ctx = canvas.getContext('2d');

  // 背景
  ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#1890ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, canvas.width, canvas.height);

  // 标题
  ctx.fillStyle = '#1890ff';
  ctx.fillRect(0, 0, canvas.width, 32);
  ctx.fillStyle = 'white';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(data.name, 12, 22);

  // 内容
  const lines = [
    `设备ID：${data.id}`,
    `线路：${data.line}`,
    `电压：${data.voltage / 1000} kV`,
    // `温度：${data.temperature}`,
    // `湿度：${data.humidity}`,
    `预警等级：${data.status}`,
    `时间：${data.time}`,
  ];
  ctx.fillStyle = 'white';
  ctx.font = '13px sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, 12, 55 + i * 20);
  });

  // 关闭按钮提示
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.font = '12px sans-serif';
  ctx.fillText('点击空白处关闭', 12, canvas.height - 10);

  return canvas;
}

// 关闭所有弹窗
function closeAllPopups() {
  if (billboardCollection) {
    activePopups.value.forEach(p => {
      billboardCollection.remove(p.billboard);
    });
  }
  activePopups.value = [];
}

function getVoltageColor(voltage) {
  if (voltage >= 500000) return Cesium.Color.RED;
  if (voltage >= 220000) return Cesium.Color.ORANGE;
  if (voltage >= 110000) return Cesium.Color.YELLOW;
  if (voltage >= 35000) return Cesium.Color.LIME;
  return Cesium.Color.CYAN;
}

function generateLineDescription(props) {
  return `
    <div style="font-size:14px; line-height:1.8;">
      <p><strong>线路名称：</strong>${props.name}</p>
      <p><strong>电压等级：</strong>${props.voltage / 1000} kV</p>
      <p><strong>运营商：</strong>${props.operator}</p>
      <p><strong>类型：</strong>${props.type === 'overhead' ? '架空' : '电缆'}</p>
      <p><strong>导线：</strong>${props.cables}根 / ${props.wires}回</p>
    </div>
  `;
}

onMounted(async () => {
  if (!viewer) {
    alert("Cesium Viewer 未注入");
    return;
  }
  await nextTick();
});

onUnmounted(() => {
  lineEntities.value.forEach(e => viewer?.entities.remove(e));
  monitorEntities.value.forEach(e => viewer?.entities.remove(e));
  if (billboardCollection) {
    viewer?.scene.primitives.remove(billboardCollection);
    billboardCollection = null;
  }
  activePopups.value = [];
  if (clickHandler) clickHandler.destroy();
});
</script>

<style lang="scss">
.tool-btn {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: white;
  text-align: center;
  &:hover {
    background: rgba(24, 144, 255, 0.5);
    border-color: #1890ff;
  }
}
</style>