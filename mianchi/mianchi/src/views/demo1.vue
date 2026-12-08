<template>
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
          </div>
        </div>
        <div class="tool-section">
          <div class="section-title">地质层高度调整</div>
          <div class="param-control">
            <div v-for="layer in layers" :key="layer.name" class="mb-2">
              <span class="block text-white mb-1"
              >{{ layer.name }} 高度 (m)：</span
              >
              <a-slider
                  v-model:value="layer.height"
                  :min="-200"
                  :max="200"
                  :step="1"
                  @change="updateLayerHeight(layer)"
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
            <a-button block @click="toImage" class="tool-btn" v-show="loadEnd"
            >导出图片</a-button
            >
          </div>
        </div>
      </div>
    </template>
  </panel>

  <div
      class="section-container"
      ref="sectionContainer"
      :style="{ display: showCanvas ? 'block' : 'none' }"
  >
    <canvas ref="sectionCanvas" @mousemove="handleMouseMove"></canvas>
    <div ref="cursor" class="cursor"></div>
    <div ref="label" class="label">
      <div>
        <span class="selectLabel">名称：</span>
        <span class="selectValue">{{ selectCoal.name }}</span>
      </div>
      <div>
        <span class="selectLabel">剖面最高点：</span>
        <span class="selectValue">{{ selectCoal.maxHeight }} m</span>
      </div>
      <div>
        <span class="selectLabel">剖面最低点：</span>
        <span class="selectValue">{{ selectCoal.minHeight }} m</span>
      </div>
      <div>
        <span class="selectLabel">此处最高点：</span>
        <span class="selectValue">{{ selectCoal.thisMaxHeight }} m</span>
      </div>
      <div>
        <span class="selectLabel">此处最低点：</span>
        <span class="selectValue">{{ selectCoal.thisMinHeight }} m</span>
      </div>
      <div>
        <span class="selectLabel">此处厚度：</span>
        <span class="selectValue">{{ selectCoal.thickness }} m</span>
      </div>
    </div>
  </div>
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
import axios from "axios";

const { viewer } = inject("$viewer_tile");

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
    tilesetUrl: "/json/5/tileset.json",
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
    tilesetUrl: "/json/2/tileset.json",
    height: -100,
    thickness: 50,
    color: Cesium.Color.DARKGREEN,
  },
]);
const loadingGeology = ref(false);
const loadingPipelines = ref(false);
const selectedLayers = ref(layers.value.map((layer) => layer.name));
const showCanvas = ref(false);
const sectionContainer = ref(null);
const sectionCanvas = ref(null);
const cursor = ref(null);
const label = ref(null);
const isClipping = ref(false);
const loadEnd = ref(false);
const selectCoal = reactive({
  name: "",
  thickness: -1,
  minHeight: -1,
  maxHeight: -1,
  thisMaxHeight: -1,
  thisMinHeight: -1,
  volume: -1,
});
const pipelineData = reactive({});
const hasPipeline = ref(false);
const pipelineStats = ref({ nodes: 0, pipes: 0, lastUpdate: "" });
const baseMapAlpha = ref(1);
let geologyPrimitives = [];
let pipelineEntities = [];
let originalPipelineEntities = [];
let polyline = null;
let eventHandler = null;
let groundLine = null;
let footLine = null;
let sectionWall = null;
let clippingPlanesList = reactive([]);
let clipModes = reactive({});
let tileSet = reactive([]);
let vlinePositions = reactive([]);
let groundLinePositions = reactive([]);
let sectionLineStart = ref(null);
let sectionLineEnd = ref(null);
let blank = ref(50);
let blankY = ref(30);
let groundFile = ref("");
let crossPointsRs2 = null;
let crossPointsRe2 = null;
let allRegions = [];
let deltaYMeter = null;

const modelInfo = reactive({
  砂砾层: { color: Cesium.Color.BROWN.toCssColorString(), index: 1 },
  黏土层: { color: Cesium.Color.YELLOW.toCssColorString(), index: 1 },
  细砾层: { color: Cesium.Color.PINK.toCssColorString(), index: 1 },
  粉质黏土: { color: Cesium.Color.BLUE.toCssColorString(), index: 1 },
  表土层: { color: Cesium.Color.DARKGREEN.toCssColorString(), index: 1 },
});

const loadGeology = async () => {
  if (!viewer) {
    console.error("Viewer is not initialized");
    alert("Cesium Viewer 未初始化");
    return;
  }

  loadingGeology.value = true;
  geologyPrimitives.forEach((primitive) =>
      viewer.scene.primitives.remove(primitive)
  );
  geologyPrimitives = [];
  tileSet.length = 0;

  let sandGravelTileset = null;

  for (const layer of layers.value) {
    if (selectedLayers.value.includes(layer.name)) {
      try {
        const tileset = new Cesium.Cesium3DTileset({
          url: layer.tilesetUrl,
          maximumScreenSpaceError: 16,
        });
        await tileset.readyPromise;
        tileset.id = layer.name;
        tileset.Label = layer.name;
        tileset.style = new Cesium.Cesium3DTileStyle({
          color: `color('${layer.color.toCssColorString()}')`,
        });

        const offset = Cesium.Cartesian3.fromElements(0, 0, layer.height);
        const modelMatrix = Cesium.Matrix4.fromTranslation(offset);
        tileset.modelMatrix = Cesium.Matrix4.multiply(
            Cesium.Matrix4.IDENTITY,
            modelMatrix,
            new Cesium.Matrix4()
        );

        viewer.scene.primitives.add(tileset);
        geologyPrimitives.push(tileset);
        tileSet.push({
          file: layer.tilesetUrl,
          name: layer.name,
          batchId: layer.name,
          color: layer.color.toCssColorString(),
          minHeight: 9999,
          maxHeight: -9999,
          volume: 9999,
        });
        if (layer.name === "砂砾层") sandGravelTileset = tileset;
      } catch (error) {
        console.error(`Failed to load layer ${layer.name}:`, error);
        alert(`加载层 ${layer.name} 失败：${error.message}`);
      }
    }
  }

  if (sandGravelTileset && sandGravelTileset.boundingSphere) {
    const boundingSphere = sandGravelTileset.boundingSphere;
    const center = boundingSphere.center;
    const cartographic = Cesium.Cartographic.fromCartesian(center);
    const longitude = Cesium.Math.toDegrees(cartographic.longitude);
    const latitude = Cesium.Math.toDegrees(cartographic.latitude);
    const height = cartographic.height + boundingSphere.radius * 2;
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(longitude, latitude, height),
      orientation: {
        heading: Cesium.Math.toRadians(0.0),
        pitch: Cesium.Math.toRadians(-45.0),
        roll: 0.0,
      },
      duration: 2,
    });
  } else {
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(111.775, 34.835, 500),
      orientation: {
        heading: Cesium.Math.toRadians(0.0),
        pitch: Cesium.Math.toRadians(-45.0),
        roll: 0.0,
      },
      duration: 2,
    });
  }

  loadingGeology.value = false;
};

const loadPipelines = async () => {
  if (!viewer) {
    console.error("Viewer is not initialized");
    alert("Cesium Viewer 未初始化");
    return;
  }

  loadingPipelines.value = true;
  try {
    viewer.scene.globe.depthTestAgainstTerrain = true;
    const response = await axios.get(
        "http://localhost:8888/3dtiles/guandao1.json"
    );
    pipelineEntities.forEach((entity) => viewer.entities.remove(entity));
    pipelineEntities = [];
    originalPipelineEntities = [];
    pipelineData.nodeMap = {};

    response.data.features.forEach((feature, index) => {
      if (!feature.geometry || !feature.geometry.coordinates) return;
      const nodeIds = feature.geometry.coordinates.map(
          (_, i) => `node_${index}_${i}`
      );
      feature.properties.node_ids = nodeIds;
      nodeIds.forEach((nodeId, i) => {
        pipelineData.nodeMap[nodeId] = {
          coords: feature.geometry.coordinates[i],
          elevation: 20,
        };
      });

      const pos = feature.geometry.coordinates.map((p) => [p[0], p[1], -2]);
      const positions = Cesium.Cartesian3.fromDegreesArrayHeights(pos.flat());
      const entity = viewer.entities.add({
        name: "燃气管网",
        id: `pipeline_${feature.properties.id}`,
        polylineVolume: {
          positions: positions,
          shape: computeCircle(0.1),
          material: Cesium.Color.RED,
          outline: true,
          outlineColor: Cesium.Color.RED,
          outlineWidth: 2,
          cornerType: Cesium.CornerType.ROUNDED,
        },
        description:
            "<p>管线埋深: 1.6m</p><p>材料: 铸铁</p><p>管道半径: 1000mm</p><p>管线编号:22</p><p>管线类型:燃气管网</p>",
      });
      pipelineEntities.push(entity);
      originalPipelineEntities.push({
        id: `pipeline_${feature.properties.id}`,
        positions: positions.slice(),
      });
    });

    hasPipeline.value = true;
    pipelineStats.value = {
      nodes: Object.keys(pipelineData.nodeMap).length,
      pipes: response.data.features.length,
      lastUpdate: new Date().toLocaleString(),
    };
  } catch (error) {
    console.error("Failed to load pipeline data:", error);
    alert("加载管道数据失败，请检查网络或数据格式");
  } finally {
    loadingPipelines.value = false;
  }
};

function computeCircle(radius) {
  const positions = [];
  for (let i = 0; i < 360; i += 20) {
    const radians = Cesium.Math.toRadians(i);
    positions.push(
        new Cesium.Cartesian2(
            radius * Math.cos(radians),
            radius * Math.sin(radians)
        )
    );
  }
  return positions;
}

const updateBaseMapAlpha = () => {
  viewer.scene.imageryLayers.get(0).alpha = baseMapAlpha.value;
};

const updateLayerHeight = (layer) => {
  const tileset = geologyPrimitives.find((p) => p.id === layer.name);
  if (tileset) {
    const offset = Cesium.Cartesian3.fromElements(0, 0, layer.height);
    const modelMatrix = Cesium.Matrix4.fromTranslation(offset);
    tileset.modelMatrix = Cesium.Matrix4.multiply(
        Cesium.Matrix4.IDENTITY,
        modelMatrix,
        new Cesium.Matrix4()
    );
    viewer.scene.requestRender();
  }
};

const getCrossPointsPromise = (positions) => {
  const allPromise = [];
  positions.forEach((position) => {
    const pnt = Cesium.Cartographic.fromCartesian(position);
    const startP = Cesium.Cartesian3.fromRadians(pnt.longitude, pnt.latitude, 3000);
    const endP = Cesium.Cartesian3.fromRadians(pnt.longitude, pnt.latitude, -2300);

    const directionS = Cesium.Cartesian3.normalize(
        Cesium.Cartesian3.subtract(endP, startP, new Cesium.Cartesian3()),
        new Cesium.Cartesian3()
    );
    const directionE = new Cesium.Cartesian3(-directionS.x, -directionS.y, -directionS.z);
    const rayS = new Cesium.Ray(startP, directionS);
    const rayE = new Cesium.Ray(endP, directionE);

    const resultsS = viewer.scene.drillPickFromRayMostDetailed(rayS, 10, [polyline]);
    const resultsE = viewer.scene.drillPickFromRayMostDetailed(rayE, 10, [polyline]);
    allPromise.push(resultsS, resultsE);
  });
  return allPromise;
};

const setHeight = (tileSet, crossPointsRs, crossPointsRe) => {
  for (const tile of tileSet) {
    const name = tile.name;
    if (crossPointsRs.hasOwnProperty(name)) {
      const arrRs = crossPointsRs[name];
      const arrRs2 = arrRs.map((val) => val[1]);
      tile.maxHeight = Math.max.apply(null, arrRs2).toFixed(2);
    }
    if (crossPointsRe.hasOwnProperty(name)) {
      const arrRe = crossPointsRe[name];
      const arrRe2 = arrRe.map((val) => val[1]);
      tile.minHeight = Math.min.apply(null, arrRe2).toFixed(2);
    }
  }
};

const allFinished = (
    start,
    end,
    distance,
    interval,
    count,
    maxHeight,
    minHeight,
    crossPointsRs,
    crossPointsRe,
    groundHeights
) => {
  if (polyline) {
    viewer.entities.remove(polyline);
    polyline = null;
  }
  makeSection(
      start,
      end,
      distance,
      interval,
      count,
      maxHeight,
      minHeight,
      crossPointsRs,
      crossPointsRe,
      groundHeights
  );
  drawAuxiliaryLineOnMap();
  drawClippingPlane();
  loadEnd.value = true;
};

const section = (start, end) => {
  showCanvas.value = true;
  isClipping.value = true;
  console.time("section");
  let interval = 5.0; // 分辨率：米
  sectionLineStart.value = start;
  sectionLineEnd.value = end;

  const startC = Cesium.Cartographic.fromCartesian(start);
  const endC = Cesium.Cartographic.fromCartesian(end);
  const geodesic = new Cesium.EllipsoidGeodesic(startC, endC);
  const distance = geodesic.surfaceDistance;
  let count = Math.round(distance / interval + 0.5);
  count = count > 100 ? 100 : count;
  interval = distance / count;

  const positions = [];
  const positionsCartographic = [];
  const crossPointsRs = {};
  const crossPointsRe = {};
  const groundHeights = [];
  let maxHeight = -999999;
  let minHeight = 999999;

  for (let i = 0; i <= count; i++) {
    const clipPoint = Cesium.Cartesian3.lerp(
        start,
        end,
        i / count,
        new Cesium.Cartesian3()
    );
    positions.push(clipPoint);
    positionsCartographic.push(Cesium.Cartographic.fromCartesian(clipPoint));
  }
  viewer.scene.globe.depthTestAgainstTerrain = false;

  const allCrossPromise = getCrossPointsPromise(positions);
  Promise.all(allCrossPromise).then((crossResults) => {
    console.timeEnd("section");
    for (let i = 0; i < crossResults.length; i++) {
      const crossResult = crossResults[i];
      if (i % 2 === 0) {
        const index = i / 2;
        crossResult.forEach((crossPosition) => {
          const b3dm = crossPosition.object.tileset.Label;
          const pnt = Cesium.Cartographic.fromCartesian(crossPosition.position);
          const batchId = crossPosition.object.tileset.id;
          if (b3dm in crossPointsRs) {
            crossPointsRs[b3dm].push([index, pnt.height ]);
          } else {
            crossPointsRs[b3dm] = [[index, pnt.height ]];
            clipModes[b3dm] = crossPosition.object.tileset;
            const tile = tileSet.find((x) => x.name === b3dm);
            if (tile) {
              tile.batchId = batchId;
            }
          }
          if (maxHeight < pnt.height) {
            maxHeight = pnt.height;
          }
        });
      } else {
        const index = (i - 1) / 2;
        crossResult.forEach((crossPosition) => {
          const b3dm = crossPosition.object.tileset.Label;
          const pnt = Cesium.Cartographic.fromCartesian(crossPosition.position);
          const batchId = crossPosition.object.tileset.id;
          if (b3dm in crossPointsRe) {
            crossPointsRe[b3dm].push([index, pnt.height ]);
          } else {
            crossPointsRe[b3dm] = [[index, pnt.height]];
          }
          if (minHeight > pnt.height) {
            minHeight = pnt.height;
          }
        });
      }
    }
    crossPointsRs2 = crossPointsRs;
    crossPointsRe2 = crossPointsRe;

    setHeight(tileSet, crossPointsRs, crossPointsRe);
    allFinished(
        start,
        end,
        distance,
        interval,
        count,
        maxHeight,
        minHeight,
        crossPointsRs,
        crossPointsRe,
        groundHeights
    );
  });
};

const makeSection = (
    start,
    end,
    distance,
    interval,
    count,
    maxHeight,
    minHeight,
    crossPointsRs,
    crossPointsRe,
    groundHeights
) => {
  maxHeight = (parseInt(maxHeight / 10) + 1) * 10;
  minHeight = (parseInt(minHeight / 10) - 1) * 10;

  const canvas = sectionCanvas.value;
  const container = sectionContainer.value;
  canvas.width = container.offsetWidth;
  canvas.height = container.offsetHeight;
  const context = canvas.getContext("2d");
  const dataWidth = canvas.width - blank.value * 2;
  const dataHeight = canvas.height - blankY.value * 2;

  renderBackground(context, dataWidth, dataHeight);
  renderCoal(
      context,
      dataWidth,
      dataHeight,
      count,
      maxHeight,
      minHeight,
      crossPointsRs,
      crossPointsRe
  );
  renderHeight(context, dataWidth, dataHeight, maxHeight, minHeight);
  renderDistance(context, dataWidth, dataHeight, distance);
};

const renderBackground = (context, width, height) => {
  context.save();
  context.beginPath();
  context.fillStyle = "#5A5A5AEE";
  context.strokeStyle = "#5A5A5AEE";
  context.fillRect(0, 0, width + blank.value * 2, height + blankY.value * 2);
  context.stroke();
  context.restore();
};

const renderCoal = (
    context,
    width,
    height,
    count,
    maxHeight,
    minHeight,
    crossPointsRs,
    crossPointsRe
) => {
  allRegions = [];
  const xAvg = width / (count + 1);
  const deltaYMeter_ = Math.abs(maxHeight - minHeight) / height;
  deltaYMeter = deltaYMeter_;
  context.save();

  Object.keys(crossPointsRs).forEach((key) => {
    const curRs = crossPointsRs[key];
    const curRe = crossPointsRe[key];
    context.lineWidth = 0.5;
    const tile = tileSet.find((x) => x.name === key);
    if (!tile) return;
    context.strokeStyle = tile.color;
    context.fillStyle = tile.color;

    if (!curRs || !curRe) return;

    const crossPointsLength =
        curRs.length <= curRe.length ? curRs.length : curRe.length;
    let rsPos = [];
    let rePos = [];
    const savePos = [];

    const isGround = key === groundFile.value;

    for (let i = 0; i < crossPointsLength; ++i) {
      const xRs = Math.round(xAvg * curRs[i][0] + xAvg / 2 + blank.value);
      const yRs = Math.round(
          height - (curRs[i][1] - minHeight) / deltaYMeter_ + blankY.value
      );
      rsPos.push([xRs, yRs]);

      const xRe = Math.round(xAvg * curRe[i][0] + xAvg / 2 + blank.value);
      const yRe = Math.round(
          height - (curRe[i][1] - minHeight) / deltaYMeter_ + blankY.value
      );
      rePos.push([xRe, yRe]);

      if (
          isGround
              ? i === crossPointsLength - 1
              : i === crossPointsLength - 1 ||
              (curRs[i + 1] && curRs[i + 1][0] - curRs[i][0] > 1) ||
              (curRe[i + 1] && curRe[i + 1][0] - curRe[i][0] > 1)
      ) {
        context.beginPath();
        context.moveTo(rsPos[0][0], rsPos[0][1]);
        savePos.push([rsPos[0][0], rsPos[0][1]]);
        for (let m = 1; m < rsPos.length; ++m) {
          context.lineTo(rsPos[m][0], rsPos[m][1]);
          savePos.push([rsPos[m][0], rsPos[m][1]]);
        }
        for (let m = rePos.length - 1; m >= 0; --m) {
          context.lineTo(rePos[m][0], rePos[m][1]);
          savePos.push([rePos[m][0], rePos[m][1]]);
        }
        context.lineTo(rsPos[0][0], rsPos[0][1]);
        savePos.push([rsPos[0][0], rsPos[0][1]]);
        context.stroke();
        context.fill();
        rsPos = [];
        rePos = [];

        allRegions.push({
          pos: savePos,
          name: tile.name,
          file: tile.file,
          minHeight: tile.minHeight,
          maxHeight: tile.maxHeight,
          volume: tile.volume,
        });
      }
    }
    context.restore();
  });
};

const renderHeight = (context, width, height, maxHeight, minHeight) => {
  context.save();
  context.lineWidth = 0.5;
  context.strokeStyle = "#00000099";
  context.fillStyle = "#FFFFFF";
  context.font = "14px Arial";
  context.textBaseline = "top";
  context.setLineDash([10, 10]);
  const tenCounts = (maxHeight - minHeight) / 10;
  const sevenNum = tenCounts % 7;
  if (sevenNum === 0) {
    for (let i = 1; i < 7; ++i) {
      const hY = (tenCounts / 7) * i * 10;
      const y = Math.round(height - hY / deltaYMeter) + blankY.value;
      context.beginPath();
      context.moveTo(blank.value, y);
      context.lineTo(blank.value + width, y);
      context.fillText(hY + minHeight + "m ", 15, y - 5);
      context.stroke();
    }
  } else {
    for (let i = 0; i < 7; ++i) {
      const hY = (((tenCounts - sevenNum) / 7) * i + sevenNum) * 10;
      const y = Math.round(height - hY / deltaYMeter) + blankY.value;
      context.beginPath();
      context.moveTo(blank.value, y);
      context.lineTo(blank.value + width, y);
      context.fillText(hY + minHeight, 15, y - 5);
      context.stroke();
    }
  }
  context.beginPath();
  context.lineWidth = 1.0;
  context.strokeStyle = "#FFFFFF";
  context.setLineDash([0]);
  context.font = "14px Arial";
  context.textBaseline = "bottom";
  context.moveTo(blank.value, height + blankY.value);
  context.lineTo(blank.value + width, height + blankY.value);
  context.moveTo(blank.value, height + blankY.value);
  context.lineTo(blank.value, blankY.value);
  context.fillText("高程(m)", 15, blankY.value - 5);
  context.fillText(
      "距离(m)",
      blank.value + width - 25,
      blankY.value + height + 20
  );
  context.stroke();
  context.restore();
};

const renderDistance = (context, width, height, distance) => {
  context.save();
  context.lineWidth = 0.5;
  context.strokeStyle = "#FFFFFF";
  context.fillStyle = "#FFFFFF";
  context.font = "14px Arial";
  context.textBaseline = "top";

  const tenDistance = parseInt(distance / 10) * 10;
  const deltaXMeter = distance / width;
  const tenCounts = tenDistance / 10;
  const num = tenCounts % 30;

  if (num === 0) {
    for (let i = 1; i < 30; ++i) {
      const hX = (tenCounts / 30) * i * 10;
      const x = Math.round(hX / deltaXMeter) + blank.value;
      context.beginPath();
      context.moveTo(x, blankY.value + height);
      context.lineTo(x, blankY.value + height + 5);
      context.fillText(hX + "m ", x, blankY.value + height + 6);
      context.stroke();
    }
  } else {
    for (let i = 0; i < 30; ++i) {
      const hX = (((tenCounts - num) / 30) * i + num) * 10;
      const x = Math.round(hX / deltaXMeter) + blank.value;
      context.beginPath();
      context.moveTo(x, blankY.value + height);
      context.lineTo(x, blankY.value + height + 5);
      context.fillText(
          hX,
          x - context.measureText(hX).width / 2,
          blankY.value + height + 6
      );
      context.stroke();
    }
  }
  context.restore();
};

const getMesByIndex = (MList, index) => {
  for (const mes of MList) {
    if (mes[0] >= index) {
      return mes[1];
    }
  }
  return MList[MList.length - 1][1];
};

const handleMouseMove = (event) => {
  if (!isClipping.value) return;
  if (event.offsetX < blank.value || event.offsetY < blankY.value) {
    vlinePositions.length = 0;
    selectCoal.name = "";
    return;
  }

  cursor.value.style.marginLeft = event.offsetX + "px";

  const start = sectionLineStart.value;
  const end = sectionLineEnd.value;

  const clipPoint = Cesium.Cartesian3.lerp(
      start,
      end,
      (event.offsetX - blank.value) /
      (sectionContainer.value.offsetWidth - blank.value * 2),
      new Cesium.Cartesian3()
  );
  let topP = Cesium.Cartographic.fromCartesian(clipPoint);
  let bottomP = Cesium.Cartographic.fromCartesian(clipPoint);
  topP.height = 3000;
  bottomP.height = -1000;
  topP = Cesium.Cartographic.toCartesian(topP);
  bottomP = Cesium.Cartographic.toCartesian(bottomP);
  vlinePositions.splice(0, vlinePositions.length, topP, bottomP);

  const index = Math.ceil(
      ((event.offsetX - blank.value) /
          (sectionContainer.value.offsetWidth - blank.value * 2)) *
      100
  );

  if (Array.isArray(allRegions)) {
    for (let i = allRegions.length - 1; i >= 0; i--) {
      const region = allRegions[i];
      const result = isInPolygon([event.offsetX, event.offsetY], region.pos);
      if (result.inner) {
        selectCoal.name = region.name;
        const maxHeight = Number(
            getMesByIndex(crossPointsRs2[region.name], index).toFixed(2)
        );
        const minHeight = Number(
            getMesByIndex(crossPointsRe2[region.name], index).toFixed(2)
        );
        selectCoal.thickness = (
            (result.height + 1) * deltaYMeter +
            (Math.random() - 0.5) * 0.2 * deltaYMeter
        ).toFixed(2);
        selectCoal.minHeight = region.minHeight;
        selectCoal.maxHeight = region.maxHeight;
        selectCoal.thisMaxHeight = maxHeight;
        selectCoal.thisMinHeight = minHeight;
        selectCoal.volume = (maxHeight - minHeight).toFixed(2);

        label.value.style.marginLeft =
            sectionContainer.value.offsetWidth - event.offsetX < 200
                ? event.offsetX - 200 + "px"
                : event.offsetX + 10 + "px";
        label.value.style.top =
            event.offsetY > 120
                ? event.offsetY - 100 + "px"
                : event.offsetY - 25 + "px";
        showSingleCoal(region.name);
        viewer.scene.requestRender();
        return;
      }
    }
  }

  showSingleCoal("");
  selectCoal.name = "";
  selectCoal.thickness = -1;
  selectCoal.minHeight = -1;
  selectCoal.maxHeight = -1;
  selectCoal.thisMaxHeight = -1;
  selectCoal.thisMinHeight = -1;
  selectCoal.volume = -1;
};

const isInPolygon = (checkPoint, polygonPoints) => {
  let counter = 0;
  let xInters;
  let p1, p2;
  const height = [];
  let inner = false;
  const pointCount = polygonPoints.length;
  p1 = polygonPoints[0];

  for (let i = 1; i <= pointCount; i++) {
    p2 = polygonPoints[i % pointCount];
    if (
        checkPoint[0] > Math.min(p1[0], p2[0]) &&
        checkPoint[0] <= Math.max(p1[0], p2[0])
    ) {
      height.push(p2[1]);
      if (checkPoint[1] <= Math.max(p1[1], p2[1])) {
        if (p1[0] !== p2[0]) {
          xInters =
              ((checkPoint[0] - p1[0]) * (p2[1] - p1[1])) / (p2[0] - p1[0]) +
              p1[1];
          if (
              checkPoint[1] === xInters ||
              Math.abs(checkPoint[1] - xInters) < 1.5
          ) {
            inner = true;
          }
          if (p1[1] === p2[1] || checkPoint[1] <= xInters) {
            counter++;
          }
        }
      }
    }
    p1 = p2;
  }
  if (inner) {
    return { inner: true, height: Math.abs(height[1] - height[0]) };
  }
  if (counter % 2 === 0) {
    return { inner: false, height: 0 };
  } else {
    return { inner: true, height: Math.abs(height[1] - height[0]) };
  }
};

const showSingleCoal = (layerName) => {
  if (!layerName || layerName === "") {
    geologyPrimitives.forEach((tileset) => {
      tileset.style = new Cesium.Cesium3DTileStyle({
        color: `color('${modelInfo[tileset.Label].color}')`,
      });
    });
    return;
  }
  const selectedLayer = layers.value.find((x) => x.name === layerName);
  if (!selectedLayer) return;

  geologyPrimitives.forEach((tileset) => {
    if (tileset.Label === layerName) {
      tileset.style = new Cesium.Cesium3DTileStyle({
        color: `color('${modelInfo[layerName].color}')`,
      });
    } else {
      tileset.style = new Cesium.Cesium3DTileStyle({
        color: "color('rgba(255, 255, 255, 0)')",
      });
    }
  });
};

const drawAuxiliaryLineOnMap = () => {
  groundLine = viewer.entities.add({
    polyline: {
      positions: groundLinePositions,
      width: 2,
      material: Cesium.Color.YELLOW,
    },
  });

  footLine = viewer.entities.add({
    polyline: {
      positions: new Cesium.CallbackProperty(() => vlinePositions, false),
      width: 1,
      material: new Cesium.PolylineDashMaterialProperty({
        color: Cesium.Color.YELLOW,
        dashLength: 15,
      }),
    },
  });
};

const drawClippingPlane = () => {
  Object.keys(clipModes).forEach((key) => {
    const model = clipModes[key];
    const inverseTransform = getInverseTransform(model);
    const clippingPlane = createPlane(
        sectionLineEnd.value,
        sectionLineStart.value,
        inverseTransform
    );
    const clippingPlanes = new Cesium.ClippingPlaneCollection({
      planes: [clippingPlane],
      edgeWidth: 2.0,
      edgeColor: Cesium.Color.BLACK,
    });
    model.clippingPlanes = clippingPlanes;
    clippingPlanesList.push(clippingPlanes);
  });

  sectionWall = viewer.entities.add({
    name: "SectionWall",
    wall: {
      positions: [sectionLineStart.value, sectionLineEnd.value],
      minimumHeights: [-1000.0, -1000.0],
      maximumHeights: [3000.0, 3000.0],
      material: Cesium.Color.BLACK.withAlpha(0.1),
    },
  });

  const clippingPlane = clippingPlanesList[0]?._planes[0];
  if (clippingPlane) {
    let heading =
        Math.atan2(clippingPlane.normal.y, clippingPlane.normal.x) -
        Cesium.Math.PI_OVER_TWO;
    heading = Cesium.Math.TWO_PI - Cesium.Math.zeroToTwoPi(heading);
    viewer.zoomTo(
        sectionWall,
        new Cesium.HeadingPitchRange(heading - 0.2, -0.4, 0.0)
    );
  }
};

const getInverseTransform = (tileSet) => {
  let transform;
  const tmp = tileSet.root.transform;
  if ((tmp && tmp.equals(Cesium.Matrix4.IDENTITY)) || !tmp) {
    transform = Cesium.Transforms.eastNorthUpToFixedFrame(
        tileSet.boundingSphere.center
    );
  } else {
    transform = Cesium.Matrix4.fromArray(tileSet.root.transform);
  }
  return Cesium.Matrix4.inverseTransformation(transform, new Cesium.Matrix4());
};

const createPlane = (p1, p2, inverseTransform) => {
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
  const up = new Cesium.Cartesian3(0, 0, 10);
  const right = Cesium.Cartesian3.subtract(p2C3, p1C3, new Cesium.Cartesian3());
  let normal = Cesium.Cartesian3.cross(right, up, new Cesium.Cartesian3());
  normal = Cesium.Cartesian3.normalize(normal, normal);
  const planeTMP = Cesium.Plane.fromPointNormal(p1C3, normal);
  return Cesium.ClippingPlane.fromPlane(planeTMP);
};

const toImage = () => {
  const canvas = sectionCanvas.value;
  canvas.toBlob((blob) => {
    const a = document.createElement("a");
    document.body.appendChild(a);
    a.download = "section.jpg";
    a.href = window.URL.createObjectURL(blob);
    a.click();
    document.body.removeChild(a);
  });
};

const startClipping = async () => {
  if (!viewer || !geologyPrimitives.length) {
    alert("请先加载地质模型");
    return;
  }

  clearClipping();
  viewer._container.style.cursor = "crosshair";
  let arr = [];

  eventHandler = new Cesium.ScreenSpaceEventHandler(viewer.canvas);
  eventHandler.setInputAction((movement) => {
    const position = viewer.camera.pickEllipsoid(
        movement.endPosition,
        viewer.scene.globe.ellipsoid
    );
    if (!Cesium.defined(position)) return;
    if (arr.length >= 1) {
      if (!polyline) {
        polyline = viewer.entities.add({
          polyline: {
            positions: new Cesium.CallbackProperty(() => arr, false),
            width: 3,
            material: Cesium.Color.RED,
            classificationType: Cesium.ClassificationType.BOTH,
            clampToGround: true,
          },
        });
      } else {
        arr.pop();
        arr.push(position);
      }
    }
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

  eventHandler.setInputAction((movement) => {
    const position = viewer.camera.pickEllipsoid(
        movement.position,
        viewer.scene.globe.ellipsoid
    );
    if (!Cesium.defined(position)) return;
    if (arr.length === 2) {
      viewer._container.style.cursor = "default";
      arr.pop();
      arr.push(position);
      eventHandler.removeInputAction(Cesium.ScreenSpaceEventType.MOUSE_MOVE);
      eventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
      section(arr[0], arr[1]);
      arr = [];
      return;
    }
    if (arr.length === 0) {
      arr.push(position.clone());
    }
    arr.push(position);
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
};

const clearClipping = () => {
  isClipping.value = false;
  showCanvas.value = false;
  loadEnd.value = false;
  if (eventHandler) {
    eventHandler.removeInputAction(Cesium.ScreenSpaceEventType.MOUSE_MOVE);
    eventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
    eventHandler = null;
  }
  if (polyline) {
    viewer.entities.remove(polyline);
    polyline = null;
  }
  if (groundLine) {
    viewer.entities.remove(groundLine);
    groundLine = null;
  }
  if (footLine) {
    viewer.entities.remove(footLine);
    footLine = null;
  }
  if (sectionWall) {
    viewer.entities.remove(sectionWall);
    sectionWall = null;
  }
  Object.keys(clipModes).forEach((key) => {
    const model = clipModes[key];
    model.clippingPlanes = null;
  });
  clipModes = {};
  clippingPlanesList.length = 0;

  const canvas = sectionCanvas.value;
  if (canvas) {
    const container = sectionContainer.value;
    canvas.width = container.offsetWidth;
    canvas.height = container.offsetHeight;
    const context = canvas.getContext("2d");
    renderBackground(context, canvas.width, canvas.height);
  }

  selectCoal.name = "";
  selectCoal.thickness = -1;
  selectCoal.minHeight = -1;
  selectCoal.maxHeight = -1;
  selectCoal.thisMaxHeight = -1;
  selectCoal.thisMinHeight = -1;
  selectCoal.volume = -1;

  viewer._container.style.cursor = "default";
  viewer.scene.requestRender();
};

watch(selectedLayers, async (newLayers, oldLayers) => {
  const toAdd = newLayers.filter((layer) => !oldLayers.includes(layer));
  const toRemove = oldLayers.filter((layer) => !newLayers.includes(layer));

  try {
    for (const layerName of toRemove) {
      const primitive = geologyPrimitives.find((p) => p.id === layerName);
      if (primitive) {
        viewer.scene.primitives.remove(primitive);
        geologyPrimitives = geologyPrimitives.filter((p) => p.id !== layerName);
        tileSet = tileSet.filter((t) => t.name !== layerName);
      }
    }

    for (const layerName of toAdd) {
      const layer = layers.value.find((l) => l.name === layerName);
      if (layer) {
        const tileset = new Cesium.Cesium3DTileset({
          url: layer.tilesetUrl,
          maximumScreenSpaceError: 16,
        });
        await tileset.readyPromise;
        tileset.id = layer.name;
        tileset.Label = layer.name;
        tileset.style = new Cesium.Cesium3DTileStyle({
          color: `color('${layer.color.toCssColorString()}')`,
        });

        const offset = Cesium.Cartesian3.fromElements(0, 0, layer.height);
        const modelMatrix = Cesium.Matrix4.fromTranslation(offset);
        tileset.modelMatrix = Cesium.Matrix4.multiply(
            tileset.modelMatrix || Cesium.Matrix4.IDENTITY,
            modelMatrix,
            new Cesium.Matrix4()
        );

        viewer.scene.primitives.add(tileset);
        geologyPrimitives.push(tileset);
        tileSet.push({
          file: layer.tilesetUrl,
          name: layer.name,
          batchId: layer.name,
          color: layer.color.toCssColorString(),
          minHeight: 9999,
          maxHeight: -9999,
          volume: 9999,
        });
      }
    }
  } catch (error) {
    console.error("Failed to update geology layers:", error);
    alert(`更新地质层失败：${error.message}`);
  }
});

onMounted(async () => {
  if (!viewer) {
    alert("Cesium Viewer 未初始化，请检查父组件注入");
    return;
  }
  await nextTick();
});

onUnmounted(() => {
  clearClipping();
  geologyPrimitives.forEach((primitive) =>
      viewer.scene.primitives(primitive)
  );
  geologyPrimitives = [];
  pipelineEntities.forEach((entity) => viewer.entities.remove(entity));
  pipelineEntities = [];
  originalPipelineEntities = [];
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
  .ant-slider .ant-slider-rail {
    background: rgba(255, 255, 255, 0.2);
  }
  .ant-slider .ant-slider-track {
    background: #1890ff;
  }
  .ant-slider .ant-slider-handle {
    border-color: #1890ff;
  }
}
.tool-btn {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 247, 0.1);
  color: white;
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
  width: 800px;
  height: 300px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 10;
}
canvas {
  width: 100%;
  height: 100%;
  border-radius: 10px;
  pointer-events: auto;
}
.cursor {
  position: absolute;
  width: 0;
  top: 5px;
  bottom: 5px;
  margin-left: 0px;
  border-left: #222222 1px dashed;
}
.label {
  user-select: none;
  position: absolute;
  width: 180px;
  min-height: 59px;
  max-height: 150px;
  top: 0px;
  margin-left: 0px;
  margin-bottom: 0px;
  border-left: #DDDDDD 1px dashed;
  border-right: #DDDDDD 1px dashed;
  background: rgba(234, 7, 34, 0.897);
  border-radius: 3px;
  font-size: 14px;
  z-index: 999;
  color: #ffffff;
  padding: 5px;
}
.selectLabel {
  color: #B5B5B5;
}
.selectValue {
  color: #DDDDDD;
}
</style>