<template>
  <!-- 场景配置面板 -->
  <panel
    :panelStyle="{
      width: '500px',
      pointerEvents: 'all',
      backgroundColor: 'rgba(0,0,0,.2)',
      color: '#fff',
      position: 'absolute',
      top: '30px',
      left: '30px',
    }"
  >
    <template #head>
      <span>场景功能配置</span>
    </template>
    <template #content>
      <div style="padding: 20px">
        <div class="divider">
          <span style="display: inline-block; width: 100px">场景配置</span>
        </div>
        <hr />
        <div class="modelSwith">
          <div style="display: flex; flex-direction: column; gap: 8px">
            <a-radio-group
              @change="changeEffect"
              v-model:value="currentEffect"
              name="radioGroup"
            ></a-radio-group>
          </div>
        </div>
        <div class="modelSwith">
          <!-- Pipeline flow commented out -->
        </div>
        <div class="modelSwith" style="margin-top: 10px">
          <span style="display: inline-block; width: 100px">天气效果:</span>
          <a-radio-group v-model:value="currentClimate" name="radioGroup">
            <a-radio v-for="item in climateOptions" :value="item.value">{{
              item.label
            }}</a-radio>
          </a-radio-group>
        </div>
        <div
          class="modelSwitch"
          style="margin-top: 10px; display: flex; align-items: center"
        >
          <span style="display: inline-block; width: 100px">积雪程度:</span>
          <span style="display: inline-block; width: 200px"
            ><a-slider v-model:value="snowRate" :min="0" :max="1" :step="0.01"
          /></span>
          <a-input-number
            v-model:value="snowRate"
            :min="0"
            :max="1"
            style="margin-left: 16px"
          />
        </div>
        <div
          class="modelSwitch"
          style="margin-top: 10px; display: flex; align-items: center"
        >
          <span style="display: inline-block; width: 100px">雨水涟漪:</span>
          <span style="display: inline-block; width: 200px"
            ><a-slider v-model:value="rainRate" :min="0" :max="1" :step="0.01"
          /></span>
          <a-input-number
            v-model:value="rainRate"
            :min="0"
            :max="1"
            style="margin-left: 16px"
          />
        </div>
        <div class="modelSwitch" style="margin-top: 10px">
          <!-- Layer switching commented out -->
        </div>
        <div
          class="modelSwitch"
          style="margin-top: 10px; display: flex; align-items: center"
        >
          <!-- Globe transparency commented out -->
        </div>
<!--        <a-button @click="flyToModel">跳转到模型</a-button>-->

        <div class="tool-buttons">
        <a-button
            block
            @click="loadPipelines"
            class="tool-btn"
            :loading="loading"
        >
          加载输电线路
        </a-button>

        </div>

      </div>
    </template>
  </panel>

  <!-- 地图工具面板 -->
  <panel
    :panelStyle="{
      width: '320px',
      pointerEvents: 'all',
      backgroundColor: 'rgba(0,0,0,.2)',
      color: '#fff',
      position: 'absolute',
      top: '30px',
      right: '30px',
    }"
  >
    <template #head>
      <span>地图工具</span>
    </template>
    <template #content>
      <div style="padding: 15px">
        <!-- 测量工具组 -->
        <div class="tool-section">
          <div class="section-title">测量工具</div>
          <div class="tool-buttons">
            <a-button
              block
              @click="startDistanceMeasurementHandler"
              @dblclick="clearDistanceMeasurement"
              class="tool-btn"
              title="单击开始测量，双击清除结果"
            >
              距离测量
            </a-button>
            <a-button
              block
              @click="startAreaMeasurementHandler"
              @dblclick="clearAreaMeasurement"
              class="tool-btn"
              title="单击开始测量，双击清除结果"
            >
              面积测量
            </a-button>
            <a-button
              block
              @click="startHeightProfileHandler"
              @dblclick="clearHeightProfile"
              class="tool-btn"
              title="单击开始测量，双击清除结果"
            >
              高差测量
            </a-button>
            <a-button
              block
              @click="startAngleMeasurementHandler"
              @dblclick="clearAngleMeasurement"
              class="tool-btn"
              title="单击开始测量，双击清除结果"
            >
              角度测量
            </a-button>
          </div>
        </div>

        <!-- 分析工具组 -->
        <div class="tool-section">
          <div class="section-title">分析工具</div>
          <div class="tool-buttons">
            <a-button
              block
              @click="startBufferAnalysisHandler"
              @dblclick="clearBufferAnalysis"
              class="tool-btn"
              title="单击开始分析，双击清除结果"
            >
              缓冲区分析
            </a-button>
            <a-button
              block
              @click="startOverlayAnalysisHandler"
              @dblclick="clearOverlayAnalysis"
              class="tool-btn"
              title="单击开始分析，双击清除结果"
            >
              叠加分析
            </a-button>
            <a-button
              block
              @click="startViewshedAnalysisHandler"
              @dblclick="clearViewshedAnalysis"
              class="tool-btn"
              title="单击开始分析，双击清除结果"
            >
              可视域分析
            </a-button>
          </div>
        </div>

        <!-- 标注工具组 -->
        <div class="tool-section">
          <div class="section-title">标注工具</div>
          <div class="tool-buttons">
            <a-button
              block
              @click="startPointAnnotationHandler"
              @dblclick="clearPointAnnotation"
              class="tool-btn"
              title="单击开始标注，双击清除结果"
            >
              点标注
            </a-button>
            <a-button
              block
              @click="startLinePolygonAnnotationHandler"
              @dblclick="clearLinePolygonAnnotation"
              class="tool-btn"
              title="单击开始标注，双击清除结果"
            >
              线面标注
            </a-button>
            <a-button
              block
              @click="startDynamicAnnotationHandler"
              @dblclick="clearDynamicAnnotation"
              class="tool-btn"
              title="单击开始标注，双击清除结果"
            >
              动态标注
            </a-button>
          </div>
        </div>

        <!-- 路径漫游组 -->
        <div class="tool-section">
          <div class="section-title">路径漫游</div>
          <div class="tool-buttons">
            <a-button
              block
              @click="startPathRoaming1Handler"
              @dblclick="clearPathRoaming1"
              class="tool-btn"
              title="单击开始漫游，双击清除结果"
            >
              漫游路线1
            </a-button>
            <a-button
              block
              @click="startPathRoaming2Handler"
              @dblclick="clearPathRoaming2"
              class="tool-btn"
              title="单击开始漫游，双击清除结果"
            >
              漫游路线2
            </a-button>
            <a-button
              block
              @click="startShortestPathHandler"
              @dblclick="clearShortestPath"
              class="tool-btn"
              title="单击开始路径规划，双击清除结果"
            >
              最短路径
            </a-button>
          </div>
        </div>
      </div>
    </template>
  </panel>
</template>

<script setup>
import { ref, inject, watch, onUnmounted } from "vue";
import * as Cesium from "cesium";
import {
  changeSky,
  changeCityEffect,
  changeRoad,
  changeClimate,
  flyToTile,
} from "@/cesiumTools/sceneManager.js";
import panel from "@/components/panel.vue";
import { startDistanceMeasurement } from "@/tool/distanceMeasurement.js";
import { startAreaMeasurement } from "@/tool/areaMeasurement.js";
import { startAngleMeasurement } from "@/tool/angleMeasurement.js";
import { startHeightProfileMeasurement } from "@/tool/heightProfileMeasurement.js";
import { startBufferAnalysis } from "@/tool/bufferAnalysis.js";
import { startOverlayAnalysis } from "@/tool/overlayAnalysis.js";
import { startViewshedAnalysis } from "@/tool/viewshedAnalysis.js";
import { startPointAnnotation } from "@/tool/pointAnnotation.js";
import { startLinePolygonAnnotation } from "@/tool/linePolygonAnnotation.js";
import { startDynamicAnnotation } from "@/tool/dynamicAnnotation.js";
import { startPathRoaming, startShortestPath } from "@/tool/pathRoaming.js";
import {
  skyBoxData,
  sceneOptions,
  roadOptions,
  climateOptions,
} from "@/config/config.js";
import axios from "axios";

// 获取 viewer 和 tiles
const { viewer, tiles } = inject("$viewer_tile");

// 保存工具实例
const distanceMeasurementInstance = ref(null);
const areaMeasurementInstance = ref(null);
const angleMeasurementInstance = ref(null);
const heightProfileInstance = ref(null);
const bufferAnalysisInstance = ref(null);
const overlayAnalysisInstance = ref(null);
const viewshedAnalysisInstance = ref(null);
const pointAnnotationInstance = ref(null);
const linePolygonAnnotationInstance = ref(null);
const dynamicAnnotationInstance = ref(null);
const pathRoaming1Instance = ref(null);
const pathRoaming2Instance = ref(null);
const shortestPathInstance = ref(null);

// 场景配置参数
const mixtrue = ref(0); // 混合程度
const skyBoxOpts = skyBoxData();
const currentEffect = ref(null);
const isScanFrame = ref(false);
const snowRate = ref(0);
const rainRate = ref(0);
const currentClimate = ref(null);
const currentRoad = ref(null);
const bufferRadius = ref(1000); // 缓冲区半径默认1公里
const viewshedDistance = ref(1000); // 可视域距离默认1公里
const viewshedHorizontalFov = ref(90); // 水平视场角默认90度
const viewshedVerticalFov = ref(60); // 垂直视场角默认60度
const dynamicSpeed = ref(100); // 动态标注速度默认100 m/s
const dynamicLoop = ref(true); // 动态标注是否循环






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
      'Δx: 12.2mm',
    'Δy: 8.9mm',
    'Δz: -13.9mm',
  ];
  ctx.fillStyle = 'white';
  ctx.font = '13px sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, 12, 55 + i * 20);
  });

  // 关闭按钮提示
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.font = '12px sans-serif';
  ctx.fillText('', 12, canvas.height - 10);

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




















// 启动距离测量
const startDistanceMeasurementHandler = () => {
  try {
    if (distanceMeasurementInstance.value) {
      distanceMeasurementInstance.value.clear();
    }
    distanceMeasurementInstance.value = startDistanceMeasurement(viewer);
    console.log("Distance measurement started");
  } catch (error) {
    console.error("Failed to start distance measurement:", error);
  }
};
const clearDistanceMeasurement = () => {
  if (distanceMeasurementInstance.value) {
    distanceMeasurementInstance.value.clear();
    distanceMeasurementInstance.value = null;
    console.log("Distance measurement cleared");
  }
};

// 启动面积测量
const startAreaMeasurementHandler = () => {
  try {
    if (areaMeasurementInstance.value) {
      areaMeasurementInstance.value.clear();
    }
    areaMeasurementInstance.value = startAreaMeasurement(viewer);
    console.log("Area measurement started");
  } catch (error) {
    console.error("Failed to start area measurement:", error);
  }
};
const clearAreaMeasurement = () => {
  if (areaMeasurementInstance.value) {
    areaMeasurementInstance.value.clear();
    areaMeasurementInstance.value = null;
    console.log("Area measurement cleared");
  }
};

// 启动角度测量
const startAngleMeasurementHandler = () => {
  try {
    if (angleMeasurementInstance.value) {
      angleMeasurementInstance.value.clear();
    }
    angleMeasurementInstance.value = startAngleMeasurement(viewer);
    console.log("Angle measurement started");
  } catch (error) {
    console.error("Failed to start angle measurement:", error);
  }
};
const clearAngleMeasurement = () => {
  if (angleMeasurementInstance.value) {
    distanceMeasurementInstance.value.clear();
    distanceMeasurementInstance.value = null;
    console.log("Distance measurement cleared");
  }
};

// 启动高差测量
const startHeightProfileHandler = () => {
  try {
    if (heightProfileInstance.value) {
      heightProfileInstance.value.clear();
    }
    heightProfileInstance.value = startHeightProfileMeasurement(viewer);
    console.log("Height profile measurement started");
  } catch (error) {
    console.error("Failed to start height profile measurement:", error);
  }
};
const clearHeightProfile = () => {
  if (heightProfileInstance.value) {
    heightProfileInstance.value.clear();
    heightProfileInstance.value = null;
    console.log("Height profile measurement cleared");
  }
};

// 启动缓冲区分析
const startBufferAnalysisHandler = () => {
  try {
    if (bufferAnalysisInstance.value) {
      bufferAnalysisInstance.value.clear();
    }
    bufferAnalysisInstance.value = startBufferAnalysis(
      viewer,
      bufferRadius.value
    );
    console.log("Buffer analysis started");
  } catch (error) {
    console.error("Failed to start buffer analysis:", error);
  }
};
const clearBufferAnalysis = () => {
  if (bufferAnalysisInstance.value) {
    bufferAnalysisInstance.value.clear();
    bufferAnalysisInstance.value = null;
    console.log("Buffer analysis cleared");
  }
};

// 启动叠加分析
const startOverlayAnalysisHandler = () => {
  try {
    if (overlayAnalysisInstance.value) {
      overlayAnalysisInstance.value.clear();
    }
    overlayAnalysisInstance.value = startOverlayAnalysis(viewer);
    console.log("Overlay analysis started");
  } catch (error) {
    console.error("Failed to start overlay analysis:", error);
  }
};
const clearOverlayAnalysis = () => {
  if (overlayAnalysisInstance.value) {
    overlayAnalysisInstance.value.clear();
    overlayAnalysisInstance.value = null;
    console.log("Overlay analysis cleared");
  }
};

// 启动可视域分析
const startViewshedAnalysisHandler = () => {
  try {
    if (viewshedAnalysisInstance.value) {
      viewshedAnalysisInstance.value.clear();
    }
    viewshedAnalysisInstance.value = startViewshedAnalysis(viewer, {
      distance: viewshedDistance.value,
      horizontalFov: Cesium.Math.toRadians(viewshedHorizontalFov.value),
      verticalFov: Cesium.Math.toRadians(viewshedVerticalFov.value),
    });
    console.log("Viewshed analysis started");
  } catch (error) {
    console.error("Failed to start viewshed analysis:", error);
  }
};
const clearViewshedAnalysis = () => {
  if (viewshedAnalysisInstance.value) {
    viewshedAnalysisInstance.value.clear();
    viewshedAnalysisInstance.value = null;
    console.log("Viewshed analysis cleared");
  }
};

// 启动点标注
const startPointAnnotationHandler = () => {
  try {
    if (pointAnnotationInstance.value) {
      pointAnnotationInstance.value.clear();
    }
    pointAnnotationInstance.value = startPointAnnotation(viewer);
    console.log("Point annotation started");
  } catch (error) {
    console.error("Failed to start point annotation:", error);
  }
};
const clearPointAnnotation = () => {
  if (pointAnnotationInstance.value) {
    pointAnnotationInstance.value.clear();
    pointAnnotationInstance.value = null;
    console.log("Point annotation cleared");
  }
};

// 启动线面标注
const startLinePolygonAnnotationHandler = () => {
  try {
    if (linePolygonAnnotationInstance.value) {
      linePolygonAnnotationInstance.value.clear();
    }
    linePolygonAnnotationInstance.value = startLinePolygonAnnotation(viewer);
    console.log("Line/polygon annotation started");
  } catch (error) {
    console.error("Failed to start line/polygon annotation:", error);
  }
};
const clearLinePolygonAnnotation = () => {
  if (linePolygonAnnotationInstance.value) {
    linePolygonAnnotationInstance.value.clear();
    linePolygonAnnotationInstance.value = null;
    console.log("Line/polygon annotation cleared");
  }
};

// 启动动态标注
const startDynamicAnnotationHandler = () => {
  try {
    if (dynamicAnnotationInstance.value) {
      dynamicAnnotationInstance.value.clear();
    }
    dynamicAnnotationInstance.value = startDynamicAnnotation(viewer, {
      speed: dynamicSpeed.value,
      loop: dynamicLoop.value,
    });
    console.log("Dynamic annotation started");
  } catch (error) {
    console.error("Failed to start dynamic annotation:", error);
  }
};
const clearDynamicAnnotation = () => {
  if (dynamicAnnotationInstance.value) {
    dynamicAnnotationInstance.value.clear();
    dynamicAnnotationInstance.value = null;
    console.log("Dynamic annotation cleared");
  }
};

// 启动路径漫游1
const startPathRoaming1Handler = () => {
  try {
    if (pathRoaming1Instance.value) {
      pathRoaming1Instance.value.clear();
    }
    pathRoaming1Instance.value = startPathRoaming(viewer, 1);
    console.log("Path roaming 1 started");
  } catch (error) {
    console.error("Failed to start path roaming 1:", error);
  }
};
const clearPathRoaming1 = () => {
  if (pathRoaming1Instance.value) {
    pathRoaming1Instance.value.clear();
    pathRoaming1Instance.value = null;
    console.log("Path roaming 1 cleared");
  }
};

// 启动路径漫游2
const startPathRoaming2Handler = () => {
  try {
    if (pathRoaming2Instance.value) {
      pathRoaming2Instance.value.clear();
    }
    pathRoaming2Instance.value = startPathRoaming(viewer, 2);
    console.log("Path roaming 2 started");
  } catch (error) {
    console.error("Failed to start path roaming 2:", error);
  }
};
const clearPathRoaming2 = () => {
  if (pathRoaming2Instance.value) {
    pathRoaming2Instance.value.clear();
    pathRoaming2Instance.value = null;
    console.log("Path roaming 2 cleared");
  }
};

// 启动最短路径
const startShortestPathHandler = () => {
  try {
    if (shortestPathInstance.value) {
      shortestPathInstance.value.clear();
    }
    shortestPathInstance.value = startShortestPath(viewer);
    console.log("Shortest path started");
  } catch (error) {
    console.error("Failed to start shortest path:", error);
  }
};
const clearShortestPath = () => {
  if (shortestPathInstance.value) {
    shortestPathInstance.value.clear();
    shortestPathInstance.value = null;
    console.log("Shortest path cleared");
  }
};

// 监听场景配置变化
watch(snowRate, (val) => {
  const targetTile = tiles.find((item) => item.type === "model");
  if (targetTile && targetTile.customShader) {
    targetTile.customShader.uniforms.u_snowAlpha.value = val;
  }
});

watch(rainRate, (val) => {
  const targetTile = tiles.find((item) => item.type === "model");
  if (targetTile && targetTile.customShader) {
    targetTile.customShader.uniforms.u_rainAlpha.value = val;
  }
});

watch(isScanFrame, (val) => {
  const targetTile = tiles.find((item) => item.type === "wireframe");
  if (targetTile) {
    targetTile.customShader.uniforms.u_isScan.value = val;
  }
});

const changeEffect = (e) => {
  const target = sceneOptions.find((item) => item.value === e.target.value);
  if (target) {
    const targetTile = tiles.find((item) => item.type === "simple");
    changeCityEffect(targetTile, target);
  }
};

watch(currentRoad, (val) => {
  const target = roadOptions.find((item) => item.value === val);
  target && changeRoad(viewer, target);
});

const flyToModel = () => {
  const targetTile = tiles.find((item) => item.type === "model");
  flyToTile(viewer, targetTile);
};

watch(currentClimate, (val) => {
  const target = climateOptions.find((item) => item.value === val);
  target && changeClimate(viewer, target);
});

// 组件卸载时清理所有工具实例
onUnmounted(() => {
  [
    distanceMeasurementInstance,
    areaMeasurementInstance,
    angleMeasurementInstance,
    heightProfileInstance,
    bufferAnalysisInstance,
    overlayAnalysisInstance,
    viewshedAnalysisInstance,
    pointAnnotationInstance,
    linePolygonAnnotationInstance,
    dynamicAnnotationInstance,
    pathRoaming1Instance,
    pathRoaming2Instance,
    shortestPathInstance,
  ].forEach((instance) => {
    if (instance.value) {
      instance.value.clear();
      instance.value = null;
    }
  });
  console.log("All tool instances cleared on unmount");
});
</script>

<style lang="scss">
.sceneManger {
  width: 25%;
  position: absolute;
  top: 4%;
  left: 4%;
  z-index: 999;
}

.skySwitch,
.modelSwith {
  display: flex;
  margin-bottom: 10px;
  align-items: center;
}

.skyitems {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-right: 10px;

  > img {
    &:hover {
      box-shadow: 0 10px 10px -10px rgba(0, 0, 0, 0.5);
      -webkit-transform: scale(1.1);
      transform: scale(1.1);
    }
  }
}

.imgStyle {
  width: 40px;
  height: 40px;
}

.sliderArea {
  display: flex;
  align-items: center;

  .slider {
    width: 100px;
  }
}

.divider {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.tool-section {
  margin-bottom: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 12px;

  &:last-child {
    border-bottom: none;
  }
}

.section-title {
  color: rgba(255, 255, 255, 0.85);
  font-size: 14px;
  margin-bottom: 10px;
  font-weight: 500;
  display: flex;
  align-items: center;

  &::before {
    content: "";
    display: inline-block;
    width: 3px;
    height: 14px;
    background: #1890ff;
    margin-right: 8px;
  }
}

.tool-buttons {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;

  .ant-btn {
    height: 32px;
    padding: 0 8px;
  }
}

.tool-btn {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #fff;
  text-align: center;
  &:hover {
    background: rgba(24, 144, 255, 0.5);
    border-color: #1890ff;
  }
}

.swipe-control {
  margin-top: 15px;
  .ant-slider {
    margin: 5px 0 0;
  }
}
</style>
