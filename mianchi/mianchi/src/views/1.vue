<template>
  <panel
    :panelStyle="{
      width: '500px',
      pointerEvents: 'all',
      backgroundColor: 'rgba(0,0,0,.2)',
      color: '#fff',
      position: 'absolute',
      top: '220px',
      left: '30px',
    }"
  >
    <template #head>
      <span>地质与管网可视化</span>
    </template>
    <template #content>
      <div style="padding: 15px">
        <div class="tool-section">
          <div class="section-title">地质模型控制</div>
          <div class="tool-buttons">
            <a-button
              block
              @click="loadGeology"
              class="tool-btn"
              :loading="loadingGeology"
            >
              加载地质模型
            </a-button>
            <a-button
              block
              @click="loadPipelines"
              class="tool-btn"
              :loading="loadingPipelines"
            >
              加载管道
            </a-button>
          </div>
        </div>
        <div class="tool-section">
          <div class="section-title">剖切参数</div>
          <div class="param-control">
            <div class="mb-2">
              <span class="block text-white mb-1">地质层选择：</span>
              <a-checkbox-group v-model:value="selectedLayers">
                <a-checkbox v-for="layer in layers" :value="layer.name">{{
                  layer.name
                }}</a-checkbox>
              </a-checkbox-group>
            </div>
            <div class="mb-2">
              <span class="block text-white mb-1">底图透明度调节：</span>
              <a-slider
                v-model:value="baseMapAlpha"
                :min="0"
                :max="1"
                :step="0.1"
                @change="updateBaseMapAlpha"
              />
            </div>
          </div>
        </div>
      </div>
    </template>
  </panel>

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
        <div class="tool-section">
          <div class="section-title">模型剖切工具</div>
          <div class="tool-buttons">
            <a-button block @click="startClipping" class="tool-btn"
              >开始剖切</a-button
            >
            <a-button block @click="clearClipping" class="tool-btn"
              >清除剖切</a-button
            >
          </div>
        </div>
      </div>
    </template>
  </panel>

  <!-- <div
    class="section-container"
    ref="sectionContainer"
    :style="{ display: showCanvas ? 'block' : 'none' }"
  > -->
  <!-- <canvas ref="sectionCanvas"></canvas>
    <div
      ref="cursor"
      style="position: absolute; height: 1px; background: yellow; display: none"
    ></div>
    <div
      ref="label"
      style="
        position: absolute;
        background: rgba(0, 0, 0, 0.7);
        color: white;
        padding: 5px;
        display: none;
      "
    ></div> -->
  <!-- </div> -->
</template>

<script setup>
import {
  ref,
  inject,
  onMounted,
  onUnmounted,
  watch,
  nextTick,
  reactive,
} from "vue";
import * as Cesium from "cesium";
import panel from "@/components/panel.vue";
import ClippingModel from "@/tool/clippingModel.js";

// 获取 Cesium viewer
const { viewer } = inject("$viewer_tile");

// 地质层定义
const layers = ref([
  {
    name: "砂砾层",
    tilesetUrl: "/json/1/tileset.json",
    height: 0,
    thickness: 10,
    color: Cesium.Color.BROWN,
  },
  {
    name: "黏土层",
    tilesetUrl: "/json/2/tileset.json",
    height: -10,
    thickness: 20,
    color: Cesium.Color.YELLOW,
  },
  {
    name: "细砾层",
    tilesetUrl: "/json/3/tileset.json",
    height: -30,
    thickness: 30,
    color: Cesium.Color.PINK,
  },
  {
    name: "粉质黏土",
    tilesetUrl: "/json/4/tileset.json",
    height: -60,
    thickness: 40,
    color: Cesium.Color.BLUE,
  },
  {
    name: "表土层",
    tilesetUrl: "/json/5/tileset.json",
    height: -100,
    thickness: 50,
    color: Cesium.Color.DARKGREEN,
  },
]);
const pipelines = ref([
  {
    id: "pipeline2",
    name: "管道2",
    positions: [
      Cesium.Cartesian3.fromDegrees(116.3913, 39.90709, 30),
      Cesium.Cartesian3.fromDegrees(116.39135, 39.907065, 0),
    ],
    diameter: 20,
    color: Cesium.Color.RED,
  },
  {
    id: "pipeline10",
    name: "管道10",
    positions: [
      Cesium.Cartesian3.fromDegrees(116.39132, 39.90708, 25),
      Cesium.Cartesian3.fromDegrees(116.39134, 39.90707, 0),
    ],
    diameter: 18,
    color: Cesium.Color.fromCssColorString("#FF5733"),
  },
  {
    id: "pipeline11",
    name: "管道11",
    positions: [
      Cesium.Cartesian3.fromDegrees(116.39131, 39.90705, 20),
      Cesium.Cartesian3.fromDegrees(116.39133, 39.90704, 0),
    ],
    diameter: 16,
    color: Cesium.Color.fromCssColorString("#33FF57"),
  },
  {
    id: "pipeline12",
    name: "管道12",
    positions: [
      Cesium.Cartesian3.fromDegrees(116.39129, 39.90703, 18),
      Cesium.Cartesian3.fromDegrees(116.39132, 39.90701, 0),
    ],
    diameter: 14,
    color: Cesium.Color.fromCssColorString("#3357FF"),
  },
  {
    id: "pipeline13",
    name: "管道13",
    positions: [
      Cesium.Cartesian3.fromDegrees(116.39128, 39.907, 22),
      Cesium.Cartesian3.fromDegrees(116.3913, 39.90698, 0),
    ],
    diameter: 15,
    color: Cesium.Color.fromCssColorString("#F3FF33"),
  },
  {
    id: "pipeline14",
    name: "管道14",
    positions: [
      Cesium.Cartesian3.fromDegrees(116.39127, 39.90697, 19),
      Cesium.Cartesian3.fromDegrees(116.39129, 39.90696, 0),
    ],
    diameter: 17,
    color: Cesium.Color.fromCssColorString("#FF33F3"),
  },
  {
    id: "pipeline8",
    name: "管道8",
    positions: [
      Cesium.Cartesian3.fromDegrees(116.39133, 39.90693, 30),
      Cesium.Cartesian3.fromDegrees(116.39135, 39.90695, 0),
    ],
    diameter: 20,
    color: Cesium.Color.PURPLE,
  },
]);

// 状态管理
const loadingGeology = ref(false);
const loadingPipelines = ref(false);
const selectedLayers = ref(layers.value.map((layer) => layer.name));
const showCanvas = ref(false);
const sectionContainer = ref(null);
const sectionCanvas = ref(null);
const cursor = ref(null);
const label = ref(null);
const baseMapAlpha = ref(1.0);
const isClipping = ref(false);
const selectCoal = reactive({
  name: "",
  thickness: -1,
  minHeight: -1,
  maxHeight: -1,
  thisMaxHeight: -1,
  thisMinHeight: -1,
  volume: -1,
});
let geologyPrimitives = [];
let pipelineEntities = [];
let polyline = null;
let eventHandler = null;
let clippingPlanes = [];
let baseMapLayer = null;
let clippingModel = null;

// 更新底图透明度
const updateBaseMapAlpha = () => {
  if (baseMapLayer) {
    baseMapLayer.alpha = baseMapAlpha.value;
    console.log("Base map alpha updated to:", baseMapAlpha.value);
  } else {
    console.error("Base map layer not found");
  }
};

// 加载管道
const loadPipelines = async () => {
  loadingPipelines.value = true;
  clearPipelines();
  console.log("Loading pipelines near Tiananmen Square...");

  try {
    const loadPromises = [];
    for (const pipeline of pipelines.value) {
      console.log(`Loading pipeline ${pipeline.name}`);
      const entity = viewer.entities.add({
        id: pipeline.id,
        polyline: {
          positions: pipeline.positions,
          width: pipeline.diameter * 2,
          material: new Cesium.PolylineGlowMaterialProperty({
            glowPower: 0.2,
            color: pipeline.color,
          }),
          clampToGround: false,
        },
      });
      pipelineEntities.push(entity);
      pipeline.entity = entity;
      loadPromises.push(Promise.resolve());
    }

    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(116.3914, 39.9042, 100),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-45),
        roll: 0.0,
      },
      duration: 1.5,
    });

    await Promise.all(loadPromises);
    console.log("Pipelines loaded:", pipelineEntities);
  } catch (error) {
    console.error("Failed to load pipelines:", error);
    alert(`加载管道失败：${error.message || "未知错误"}`);
  } finally {
    loadingPipelines.value = false;
  }
};

// 清除管道
const clearPipelines = () => {
  pipelineEntities.forEach((entity) => {
    viewer.entities.remove(entity);
  });
  pipelineEntities = [];
};

// 初始化 ClippingModel
const initClippingModel = () => {
  console.log("Initializing ClippingModel...");
  console.log("Viewer:", viewer);
  console.log("SectionCanvas:", sectionCanvas.value);
  console.log("SectionContainer:", sectionContainer.value);
  console.log("Cursor:", cursor.value);
  console.log("Label:", label.value);
  if (!viewer || !sectionCanvas.value || !sectionContainer.value) {
    console.error(
      "Cannot initialize ClippingModel: viewer or DOM elements not ready"
    );
    return;
  }
  clippingModel = new ClippingModel({
    viewer,
    canvas: sectionCanvas.value,
    sectionContainer: sectionContainer.value,
    cursor: cursor.value,
    label: label.value,
    isClipping,
    isShowCanvas: showCanvas,
    selectCoal,
    tileSets: geologyPrimitives,
    pipelines: pipelineEntities,
  });
  console.log("ClippingModel initialized:", clippingModel);
};

// 加载地质模型
const loadGeology = async () => {
  loadingGeology.value = true;
  clearGeology();
  console.log("Loading pre-built geology models...");

  try {
    viewer.scene.globe.translucency.enabled = true;
    viewer.scene.globe.translucency.frontFaceAlpha = 0.5;
    viewer.scene.globe.translucency.backFaceAlpha = 0.5;

    const loadPromises = [];
    for (const layer of layers.value) {
      if (selectedLayers.value.includes(layer.name)) {
        console.log(`Loading tileset for ${layer.name} at ${layer.tilesetUrl}`);
        const tileset = viewer.scene.primitives.add(
          new Cesium.Cesium3DTileset({
            url: layer.tilesetUrl,
          })
        );
        tileset.style = new Cesium.Cesium3DTileStyle({
          color: `color("${layer.color.toCssColorString()}")`,
        });
        loadPromises.push(
          tileset.readyPromise.then(() => {
            console.log(`Tileset ${layer.name} loaded successfully`);
            const boundingSphere = tileset.boundingSphere;
            console.log(`Bounding sphere of ${layer.name}:`, boundingSphere);
            viewer.camera.flyToBoundingSphere(boundingSphere, {
              duration: 1.5,
              offset: new Cesium.HeadingPitchRange(
                0,
                Cesium.Math.toRadians(-45),
                1000
              ),
            });
          })
        );
        tileset.id = layer.name;
        geologyPrimitives.push(tileset);
        layer.primitive = tileset;
        if (clippingModel) {
          clippingModel.tileSets = geologyPrimitives;
        }
      }
    }
    await Promise.all(loadPromises);
    console.log("GeologyPrimitives after loading:", geologyPrimitives);
  } catch (error) {
    consola.error("Failed to load pre-built geology models:", error);
    alert(`加载预建地质模型失败：${error.message || "未知错误"}`);
  } finally {
    loadingGeology.value = false;
    viewer.scene.globe.depthTestAgainstTerrain = false;
  }
};

// 清除地质模型和切割
const clearGeology = () => {
  geologyPrimitives.forEach((primitive) => {
    viewer.scene.primitives.remove(primitive);
  });
  geologyPrimitives = [];
  viewer.entities.removeAll();
  clippingPlanes.forEach((cp) => cp.removeAll());
  clippingPlanes = [];
  viewer.scene.globe.translucency.enabled = false;
  showCanvas.value = false;
  if (clippingModel) {
    clippingModel.tileSets = [];
    clippingModel.pipelines = [];
    clippingModel.clear();
  }
  clearPipelines();
  // 重新初始化 ClippingModel
  initClippingModel();
};

// 绘制剖面并切割
const drawSection = async () => {
  if (!geologyPrimitives.length && !pipelineEntities.length) {
    alert("请先加载地质模型或管道");
    return;
  }

  showCanvas.value = true;
  await nextTick();

  sectionCanvas.value.width = sectionContainer.value.offsetWidth;
  sectionCanvas.value.height = sectionContainer.value.offsetHeight;

  eventHandler = new Cesium.ScreenSpaceEventHandler(viewer.canvas);
  const positions = [];

  eventHandler.setInputAction((movement) => {
    const position = viewer.camera.pickEllipsoid(
      movement.endPosition,
      viewer.scene.globe.ellipsoid
    );
    if (!Cesium.defined(position)) return;

    if (positions.length >= 1) {
      if (!polyline) {
        polyline = viewer.entities.add({
          polyline: {
            positions: new Cesium.CallbackProperty(() => positions, false),
            width: 3,
            material: Cesium.Color.RED,
            clampToGround: true,
          },
        });
      } else {
        positions[1] = position;
      }
    }
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

  eventHandler.setInputAction((movement) => {
    const position = viewer.camera.pickEllipsoid(
      movement.position,
      viewer.scene.globe.ellipsoid
    );
    if (!Cesium.defined(position)) return;

    if (positions.length === 2) {
      positions[1] = position;
      eventHandler.destroy();
      eventHandler = null;
      computeSectionAndClip(positions[0], positions[1]);
      positions.length = 0;
      return;
    }
    positions.push(position);
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
};

// 计算剖面并切割
const computeSectionAndClip = (start, end) => {
  const interval = 5.0;
  const startC = Cesium.Cartographic.fromCartesian(start);
  const endC = Cesium.Cartographic.fromCartesian(end);
  const geodesic = new Cesium.EllipsoidGeodesic(startC, endC);
  const distance = geodesic.surfaceDistance;
  const count = Math.min(Math.round(distance / interval), 100);

  const positions = [];
  for (let i = 0; i <= count; i++) {
    const clipPoint = Cesium.Cartesian3.lerp(
      start,
      end,
      i / count,
      new Cesium.Cartesian3()
    );
    positions.push(Cesium.Cartographic.fromCartesian(clipPoint));
  }

  const crossPoints = [
    ...layers.value
      .filter((layer) => selectedLayers.value.includes(layer.name))
      .map((layer) => {
        const primitive = layer.primitive;
        if (primitive && primitive.boundingSphere) {
          return {
            name: layer.name,
            color: layer.color,
            top: Array(count + 1).fill(primitive.boundingSphere.center.z),
            bottom: Array(count + 1).fill(
              primitive.boundingSphere.center.z - layer.thickness
            ),
          };
        }
        return {
          name: layer.name,
          color: layer.color,
          top: positions.map(() => layer.height),
          bottom: positions.map(() => layer.height - layer.thickness),
        };
      }),
    ...pipelines.value.map((pipeline) => {
      const height = Cesium.Cartographic.fromCartesian(
        pipeline.positions[0]
      ).height;
      return {
        name: pipeline.name,
        color: pipeline.color,
        top: Array(count + 1).fill(height + pipeline.diameter / 2),
        bottom: Array(count + 1).fill(height - pipeline.diameter / 2),
      };
    }),
  ];

  renderSection(crossPoints, distance, count);
  clipModel(start, end);
};

// 渲染剖面图
const renderSection = (crossPoints, distance, count) => {
  const canvas = sectionCanvas.value;
  const context = canvas.getContext("2d");
  const width = canvas.width - 50 * 2;
  const height = canvas.height - 30 * 2;

  const allHeights = crossPoints.flatMap((layer) => [
    ...layer.top,
    ...layer.bottom,
  ]);
  const maxHeight = Math.max(...allHeights);
  const minHeight = Math.min(...allHeights);

  context.fillStyle = "#5A5A5AEE";
  context.fillRect(0, 0, canvas.width, canvas.height);

  crossPoints.forEach((layer) => {
    context.beginPath();
    context.fillStyle = `rgba(${layer.color.red * 255}, ${
      layer.color.green * 255
    }, ${layer.color.blue * 255}, 0.8)`;

    for (let i = 0; i <= count; i++) {
      const x = (width / count) * i + 50;
      const y =
        height -
        ((layer.top[i] - minHeight) / (maxHeight - minHeight)) * height +
        30;
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }

    for (let i = count; i >= 0; i--) {
      const x = (width / count) * i + 50;
      const y =
        height -
        ((layer.bottom[i] - minHeight) / (maxHeight - minHeight)) * height +
        30;
      context.lineTo(x, y);
    }

    context.closePath();
    context.fill();

    const midX = 50 + width / 2;
    const midY =
      height -
      ((layer.top[0] - minHeight) / (maxHeight - minHeight)) * height +
      30;
    context.fillStyle = "#FFFFFF";
    context.font = "12px Arial";
    context.textAlign = "center";
    context.fillText(layer.name, midX, midY - 5);
  });

  context.fillStyle = "#FFFFFF";
  context.font = "14px Arial";
  context.textAlign = "left";
  context.fillText(`${minHeight.toFixed(1)} m`, 15, height + 30 - 5);
  context.fillText(`${maxHeight.toFixed(1)} m`, 15, 30 + 5);
  context.fillText(
    `${distance.toFixed(1)} m`,
    width + 50 - 50,
    height + 30 + 15
  );
};

// 切割模型
const clipModel = (start, end) => {
  const inverseTransform = Cesium.Transforms.eastNorthUpToFixedFrame(
    Cesium.Cartesian3.fromDegrees(116.3914, 39.9042)
  );
  const clippingPlane = createClippingPlane(start, end, inverseTransform);

  geologyPrimitives.forEach((primitive) => {
    if (selectedLayers.value.includes(primitive.id)) {
      const clippingCollection = new Cesium.ClippingPlaneCollection({
        planes: [clippingPlane],
        edgeWidth: 2.0,
        edgeColor: Cesium.Color.BLACK,
      });
      primitive.clippingPlanes = clippingCollection;
      clippingPlanes.push(clippingCollection);
    }
  });

  pipelineEntities.forEach((entity) => {
    entity.polyline.clippingPlanes = new Cesium.ClippingPlaneCollection({
      planes: [clippingPlane],
      edgeWidth: 2.0,
      edgeColor: Cesium.Color.BLACK,
    });
    clippingPlanes.push(entity.polyline.clippingPlanes);
  });

  viewer.entities.add({
    wall: {
      positions: [start, end],
      minimumHeights: [-3000, -3000],
      maximumHeights: [3000, 3000],
      material: Cesium.Color.BLACK.withAlpha(0.1),
      outline: true,
      outlineColor: Cesium.Color.WHITE,
    },
  });
};

// 创建切割平面
const createClippingPlane = (p1, p2, inverseTransform) => {
  const p1C3 = Cesium.Matrix4.multiplyByPoint(
    inverseTransform,
    p1,
    new Cesium.Cartesian3()
  );
  const p2C3 = Cesium.Matrix4.multiplyByPoint(
    inverseTransform,
    p2,
    new Cesium.Cartesian3()
  );
  const up = new Cesium.Cartesian3(0, 0, 1);
  const right = Cesium.Cartesian3.subtract(p2C3, p1C3, new Cesium.Cartesian3());
  const normal = Cesium.Cartesian3.cross(right, up, new Cesium.Cartesian3());
  Cesium.Cartesian3.normalize(normal, normal);
  const plane = Cesium.Plane.fromPointNormal(p1C3, normal);
  return Cesium.ClippingPlane.fromPlane(plane);
};

// 清除剖面和切割
const clearSection = () => {
  if (polyline) {
    viewer.entities.remove(polyline);
    polyline = null;
  }
  if (eventHandler) {
    eventHandler.destroy();
    eventHandler = null;
  }
  clippingPlanes.forEach((cp) => cp.removeAll());
  clippingPlanes = [];
  geologyPrimitives.forEach((primitive) => {
    if (primitive.clippingPlanes) {
      primitive.clippingPlanes = undefined;
    }
  });
  pipelineEntities.forEach((entity) => {
    if (entity.polyline.clippingPlanes) {
      entity.polyline.clippingPlanes = undefined;
    }
  });
  showCanvas.value = false;
};

// 开始剖切
const startClipping = () => {
  if (!clippingModel) {
    console.error("ClippingModel not initialized, reinitializing...");
    initClippingModel();
    if (!clippingModel) {
      alert("剖切模型初始化失败，请检查 DOM 元素和依赖");
      return;
    }
  }
  if (!geologyPrimitives.length && !pipelineEntities.length) {
    console.error("No geology models or pipelines loaded");
    alert("请先加载地质模型或管道");
    return;
  }
  console.log("Starting clipping with ClippingModel:", clippingModel);
  clippingModel.startClipping();
};

// 清除剖切
const clearClipping = () => {
  if (!clippingModel) {
    console.error("ClippingModel not initialized");
    return;
  }
  clippingModel.clear();
};

// 监听地质层选择变化
watch(selectedLayers, (newValue) => {
  console.log("Selected layers updated:", newValue);
  loadGeology();
});

// 生命周期
onMounted(async () => {
  if (!viewer) {
    console.error("Cesium Viewer not injected");
    alert("Cesium Viewer 未正确注入，请检查 $viewer_tile 提供者");
    return;
  }
  console.log("Viewer initialized:", viewer);
  // 配置腾讯地图影像提供者
  const imageryProvider = new Cesium.UrlTemplateImageryProvider({
    url: "https://rt{0-3}.map.gtimg.com/tile?z={z}&x={x}&y={y}&styleid=4&scene=0&version=347&key=YOUR_VALID_API_KEY",
    maximumLevel: 18, // 限制最大缩放级别
  });
  imageryProvider.errorEvent.addEventListener((error) => {
    console.warn("瓦片加载失败:", error);
  });
  baseMapLayer = viewer.imageryLayers.addImageryProvider(imageryProvider);
  viewer.terrainProvider = new Cesium.EllipsoidTerrainProvider();
  await nextTick();
  initClippingModel();
  console.log("ClippingModel after init:", clippingModel);
});

onUnmounted(() => {
  clearGeology();
  clearPipelines();
  if (clippingModel) {
    clippingModel.clear();
  }
  if (baseMapLayer) {
    viewer.imageryLayers.remove(baseMapLayer);
    baseMapLayer = null;
  }
});
</script>

<style lang="scss">
#cesiumContainer {
  z-index: 1;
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
.param-control {
  background: rgba(0, 0, 0, 0.15);
  padding: 10px;
  border-radius: 4px;
  margin-top: 10px;
  .ant-checkbox-wrapper {
    color: #fff;
    margin-bottom: 4px;
  }
  .ant-slider {
    .ant-slider-rail {
      background: rgba(255, 255, 255, 0.2);
    }
    .ant-slider-track {
      background: #1890ff;
    }
    .ant-slider-handle {
      border-color: #1890ff;
    }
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
.section-container {
  position: absolute;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  width: 600px;
  height: 300px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.2);
  z-index: 10;
}
canvas {
  width: 100%;
  height: 100%;
}
</style>
