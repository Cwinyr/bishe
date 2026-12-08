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
      <span>管网可视化</span>
    </template>
    <template #content>
      <div style="padding: 15px">
        <div class="tool-section">
          <div class="section-title">管网控制</div>
          <div class="tool-buttons">
            <a-button
              block
              @click="loadPipeline"
              class="tool-btn"
              :loading="loadingPipeline"
            >
              加载管网数据
            </a-button>
            <a-button
              block
              @click="clearPipeline"
              class="tool-btn"
              :disabled="!hasPipeline"
            >
              清除管网
            </a-button>
            <a-button
              block
              @click="togglePipelineVisibility"
              class="tool-btn"
              :disabled="!hasPipeline"
            >
              {{ pipelineVisible ? "隐藏管网" : "显示管网" }}
            </a-button>
            <a-button
              block
              @click="toggleTilesetVisibility"
              class="tool-btn"
              :disabled="!hasPipeline"
            >
              {{ tilesetVisible ? "隐藏倾斜摄影" : "显示倾斜摄影" }}
            </a-button>
          </div>
        </div>

        <div class="tool-section">
          <div class="section-title">管网分析</div>
          <div class="tool-buttons">
            <a-button
              block
              @click="startFlowAnalysis"
              class="tool-btn"
              :disabled="!hasPipeline"
            >
              {{ flowActive ? "关闭流向性分析" : "管线流向性分析" }}
            </a-button>
            <a-button
              block
              @click="startProfileAnalysis"
              class="tool-btn"
              :disabled="!hasPipeline"
            >
              纵断面分析
            </a-button>
            <a-button
              block
              @click="startBurstAnalysis"
              class="tool-btn"
              :disabled="!hasPipeline"
            >
              爆管分析
            </a-button>
            <a-button
              block
              @click="startConnectivityAnalysis"
              class="tool-btn"
              :disabled="!hasPipeline"
            >
              连通性分析
            </a-button>
          </div>
        </div>

        <div class="tool-section">
          <div class="section-title">险情模拟</div>
          <div class="tool-buttons">
            <a-button
              block
              @click="startFireHazard"
              class="tool-btn"
              :disabled="!hasPipeline || fireActive"
            >
              模拟火灾险情
            </a-button>
            <a-button
              block
              @click="stopFireHazard"
              class="tool-btn"
              :disabled="!fireActive"
            >
              停止火灾模拟
            </a-button>
          </div>
          <div v-if="fireActive" class="operation-tips">
            <p>点击附近管点控制险情（范围：50米）</p>
          </div>
        </div>

        <div class="tool-section" v-if="hasPipeline">
          <div class="section-title">管网信息</div>
          <div class="pipeline-info">
            <p>节点数量: {{ pipelineStats.nodes }}</p>
            <p>管线数量: {{ pipelineStats.pipes }}</p>
            <p>最后更新: {{ pipelineStats.lastUpdate }}</p>
          </div>
        </div>

        <!-- 纵断面图 -->
        <div class="tool-section" v-if="hasPipeline">
          <div class="section-title">纵断面与截面分析</div>
          <canvas id="profileChart" style="width: 100%; height: 300px"></canvas>
          <div v-if="profileAnalysisActive" class="operation-tips">
            <p>左键点击选择起点和终点（共两点）</p>
            <p>右键取消分析</p>
            <p>提示：图中橙色圆形表示管道截面，半径反映管径</p>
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
            <a-button block @click="startBufferAnalysis" class="tool-btn"
              >缓冲区分析</a-button
            >
            <a-button block @click="startOverlayAnalysis" class="tool-btn"
              >叠加分析</a-button
            >
            <a-button block @click="startViewshedAnalysis" class="tool-btn"
              >可视域分析</a-button
            >
          </div>
        </div>

        <!-- 标注工具组 -->
        <div class="tool-section">
          <div class="section-title">标注工具</div>
          <div class="tool-buttons">
            <a-button block @click="startPointAnnotation" class="tool-btn"
              >点标注</a-button
            >
            <a-button block @click="startLinePolygonAnnotation" class="tool-btn"
              >线面标注</a-button
            >
            <a-button block @click="startDynamicAnnotation" class="tool-btn"
              >动态标注</a-button
            >
          </div>
        </div>

        <!-- 路径漫游组 -->
        <div class="tool-section">
          <div class="section-title">路径漫游</div>
          <div class="tool-buttons">
            <a-button block @click="startPathRoaming1" class="tool-btn"
              >漫游路线1</a-button
            >
            <a-button block @click="startPathRoaming2" class="tool-btn"
              >漫游路线2</a-button
            >
            <a-button block @click="startShortestPath" class="tool-btn"
              >最短路径</a-button
            >
          </div>
        </div>

        <!-- 地下分析 -->
        <div class="tool-section">
          <div class="section-title">地下分析</div>
          <div class="tool-buttons">
            <a-button
              block
              @click="toggleUndergroundMode"
              class="tool-btn"
              :type="isUndergroundMode ? 'primary' : 'default'"
            >
              {{ isUndergroundMode ? "退出地下模式" : "地下场景开挖" }}
            </a-button>
            <a-button
              block
              @click="clearUnderground"
              class="tool-btn"
              :disabled="!isUndergroundMode && !hasUndergroundContent"
            >
              清除开挖
            </a-button>
          </div>

          <!-- 操作提示 -->
          <div v-if="isUndergroundMode" class="operation-tips">
            <p>左键点击添加开挖点（建议点间距大于 10 米）</p>
            <p>右键点击完成绘制</p>
            <p>ESC键取消当前绘制</p>
          </div>
        </div>
      </div>
    </template>
  </panel>
</template>

<script setup>
import { ref, inject, onUnmounted, onMounted } from "vue";
import * as Cesium from "cesium";
import axios from "axios";
import Chart from "chart.js/auto";
import { UndergroundTool } from "@/tool/undergroundTool.js";
import panel from "@/components/panel.vue";

// 获取viewer
const { viewer, tiles } = inject("$viewer_tile");

// 管网状态
const loadingPipeline = ref(false);
const hasPipeline = ref(false);
const pipelineVisible = ref(true);
const pipelineStats = ref({
  nodes: 0,
  pipes: 0,
  lastUpdate: "",
});
// 倾斜摄影模型可见性状态（针对 mianchi 模型）
const tilesetVisible = ref(true);

// 火灾险情状态
const fireActive = ref(false);
let fireParticleSystem = null;
let fireHandler = null;
let firePosition = null;

// 切换 mianchi 模型的可见性
const toggleTilesetVisibility = () => {
  if (!viewer) {
    console.error("Viewer is not initialized");
    return;
  }
  if (!tiles || !Array.isArray(tiles)) {
    console.error("Tiles is not an array or not initialized");
    return;
  }

  const mianchiTileset = tiles.find((tile) => tile.type === "model");
  if (!mianchiTileset) {
    console.error("Mianchi tileset (type: model) not found");
    return;
  }

  tilesetVisible.value = !tilesetVisible.value;
  mianchiTileset.show = tilesetVisible.value;
  console.log(`Mianchi tileset visibility set to: ${tilesetVisible.value}`);
  viewer.scene.requestRender();
};

// 调试 tiles 数组
onMounted(() => {
  console.log("Injected tiles array:", tiles);
  if (tiles && Array.isArray(tiles)) {
    tiles.forEach((tile, index) => {
      console.log(`Tile ${index}:`, {
        type: tile.type,
        url: tile.url,
        ready: tile.ready,
        show: tile.show,
      });
    });
  }
});

// 管网实体集合
let pipelineEntities = [];
let pipelineData = null;
let flowActive = ref(false);
let profileAnalysisActive = ref(false);
let profilePoints = [];
let profileHandler = null;

// 颜色定义
const NODE_COLORS = {
  water_source: Cesium.Color.AQUA,
  valve: Cesium.Color.YELLOW,
  junction: Cesium.Color.WHITE,
  hydrant: Cesium.Color.RED,
  sewer_outlet: Cesium.Color.GREEN,
  gas_valve: Cesium.Color.ORANGE,
  inspection_chamber: Cesium.Color.PURPLE,
};

const PIPE_COLORS = {
  water_supply: Cesium.Color.BLUE.withAlpha(0.7),
  sewer: Cesium.Color.GREEN.withAlpha(0.7),
  gas_drainage: Cesium.Color.RED.withAlpha(0.7),
  fire_protection: Cesium.Color.ORANGE.withAlpha(0.7),
};

// 创建动态流动材质
function createFlowMaterial(color, duration = 3.0) {
  try {
    return Cesium.Material.fromType("Stripe", {
      evenColor: color,
      oddColor: color.clone().withAlpha(0.3),
      repeat: 10,
      offset: 0.0,
      orientation: Cesium.StripeOrientation.HORIZONTAL,
    });
  } catch (error) {
    console.warn("Failed to create flow material, using static color:", error);
    return color;
  }
}

// 管线流向性分析
function startFlowAnalysis() {
  if (!viewer || !pipelineEntities.length) {
    console.error("No pipeline entities available");
    return;
  }

  flowActive.value = !flowActive.value;
  pipelineEntities.forEach((entity) => {
    if (entity.polyline) {
      entity.polyline.material = flowActive.value
        ? createFlowMaterial(
            PIPE_COLORS[entity.name] || Cesium.Color.GRAY.withAlpha(0.7)
          )
        : PIPE_COLORS[entity.name] || Cesium.Color.GRAY.withAlpha(0.7);
    }
  });
  console.log(`Flow analysis ${flowActive.value ? "enabled" : "disabled"}`);
}

// 计算沿线距离
function calculateDistances(positions) {
  let distances = [0];
  for (let i = 1; i < positions.length; i++) {
    const dist = Cesium.Cartesian3.distance(
      Cesium.Cartographic.toCartesian(positions[i - 1]),
      Cesium.Cartographic.toCartesian(positions[i])
    );
    distances.push(distances[i - 1] + dist);
  }
  return distances;
}

// 查找最近的管线
function findNearestPipeline(startPoint, endPoint) {
  let nearestPipe = null;
  let minDistance = Infinity;

  pipelineData.features.forEach((feature) => {
    if (feature.geometry.type === "LineString") {
      const prop = feature.properties;
      const nodeCoords = prop.node_ids
        .map((nodeId) => {
          const node = pipelineData.nodeMap[nodeId];
          return node ? [node.coords[0], node.coords[1]] : null;
        })
        .filter((coord) => coord !== null);

      if (nodeCoords.length < 2) return;

      const pipeStart = Cesium.Cartesian3.fromDegrees(
        nodeCoords[0][0],
        nodeCoords[0][1]
      );
      const pipeEnd = Cesium.Cartesian3.fromDegrees(
        nodeCoords[nodeCoords.length - 1][0],
        nodeCoords[nodeCoords.length - 1][1]
      );
      const distStart = Cesium.Cartesian3.distance(startPoint, pipeStart);
      const distEnd = Cesium.Cartesian3.distance(endPoint, pipeEnd);

      const totalDist = distStart + distEnd;
      if (totalDist < minDistance) {
        minDistance = totalDist;
        nearestPipe = feature;
      }
    }
  });

  return nearestPipe;
}

// 纵断面分析
function analyzeProfile(startPoint, endPoint) {
  if (!viewer || !pipelineData) {
    console.error("Viewer or pipeline data not initialized");
    return;
  }

  const startCartographic = Cesium.Cartographic.fromCartesian(startPoint);
  const endCartographic = Cesium.Cartographic.fromCartesian(endPoint);

  const nearestPipe = findNearestPipeline(startPoint, endPoint);
  if (!nearestPipe) {
    console.warn("No pipeline found near selected points");
    return;
  }

  const prop = nearestPipe.properties;
  const nodeMap = pipelineData.nodeMap;

  const coords = prop.node_ids
    .map((nodeId) => {
      const node = nodeMap[nodeId];
      if (!node) {
        console.warn(`Node ${nodeId} not found for pipeline ${prop.id}`);
        return null;
      }
      return {
        lng: node.coords[0],
        lat: node.coords[1],
        elevation: node.elevation || 0,
        diameter: prop.diameter || 0.1,
      };
    })
    .filter((coord) => coord !== null);

  if (coords.length < 2) {
    console.warn(`Invalid coordinates for pipeline ${prop.id}`);
    return;
  }

  const cartographicPositions = coords.map((coord) =>
    Cesium.Cartographic.fromDegrees(coord.lng, coord.lat, coord.elevation)
  );

  const terrainHeights = cartographicPositions.map(() => 0);
  const pipeHeights = coords.map(
    (coord) => coord.elevation + coord.diameter / 2
  );
  const pipeDiameters = coords.map((coord) => coord.diameter);

  drawProfileChart(
    cartographicPositions,
    terrainHeights,
    pipeHeights,
    pipeDiameters,
    prop.id
  );
}

// 绘制纵断面图与截面
function drawProfileChart(
  positions,
  terrainHeights,
  pipeHeights,
  pipeDiameters,
  pipeId
) {
  const distances = calculateDistances(positions);

  const minHeight = Math.min(...pipeHeights) - Math.max(...pipeDiameters);
  const maxHeight = Math.max(...pipeHeights) + Math.max(...pipeDiameters);
  const buffer = 0.5;
  const yMin = Math.min(minHeight - buffer, -3.0);
  const yMax = Math.max(maxHeight + buffer, 0.5);

  const diameterScale = 50;
  const sectionData = pipeHeights.map((height, i) => ({
    x: distances[i],
    y: height,
    r: (pipeDiameters[i] / 2) * diameterScale,
  }));

  const chartDom = document.getElementById("profileChart");
  if (chartDom) {
    const ctx = chartDom.getContext("2d");
    if (chartDom.chart) {
      chartDom.chart.destroy();
    }
    chartDom.chart = new Chart(ctx, {
      data: {
        labels: distances.map((d) => d.toFixed(2)),
        datasets: [
          {
            type: "line",
            label: "地形高度",
            data: terrainHeights,
            borderColor: "rgba(75, 192, 192, 1)",
            fill: false,
            pointRadius: 4,
            pointBackgroundColor: "rgba(75, 192, 192, 1)",
          },
          {
            type: "line",
            label: `管道高度 (${pipeId})`,
            data: pipeHeights,
            borderColor: "rgba(255, 99, 132, 1)",
            fill: false,
            pointRadius: 4,
            pointBackgroundColor: "rgba(255, 99, 132, 1)",
          },
          {
            type: "bubble",
            label: `管道截面 (${pipeId})`,
            data: sectionData,
            backgroundColor: "rgba(255, 159, 64, 0.5)",
            borderColor: "rgba(255, 159, 64, 1)",
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        scales: {
          x: {
            title: {
              display: true,
              text: "距离 (米)",
            },
          },
          y: {
            title: {
              display: true,
              text: "高度 (米)",
            },
            min: yMin,
            max: yMax,
          },
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: (context) => {
                if (context.dataset.label.includes("截面")) {
                  const diameter = pipeDiameters[context.dataIndex].toFixed(3);
                  return `管道直径: ${diameter} 米`;
                }
                const height = context.parsed.y.toFixed(2);
                return `${context.dataset.label}: ${height} 米`;
              },
            },
          },
        },
      },
    });
  } else {
    console.error("Profile chart canvas not found");
  }
}

// 启动纵断面分析
function startProfileAnalysis() {
  if (!viewer) {
    console.error("Viewer not initialized");
    return;
  }

  profileAnalysisActive.value = !profileAnalysisActive.value;
  if (!profileAnalysisActive.value) {
    if (profileHandler) {
      profileHandler.destroy();
      profileHandler = null;
    }
    profilePoints = [];
    viewer.entities.removeById("profile_start");
    viewer.entities.removeById("profile_end");
    const chartDom = document.getElementById("profileChart");
    if (chartDom && chartDom.chart) {
      chartDom.chart.destroy();
    }
    return;
  }

  profileHandler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  profilePoints = [];

  profileHandler.setInputAction((click) => {
    const cartesian = viewer.camera.pickEllipsoid(
      click.position,
      viewer.scene.globe.ellipsoid
    );
    if (cartesian) {
      const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
      const height = viewer.scene.globe.getHeight(cartographic) || 0;
      const adjustedCartesian = Cesium.Cartesian3.fromRadians(
        cartographic.longitude,
        cartographic.latitude,
        height - 2.0
      );
      profilePoints.push(adjustedCartesian);
      const id = profilePoints.length === 1 ? "profile_start" : "profile_end";
      viewer.entities.add({
        id: id,
        position: adjustedCartesian,
        point: {
          pixelSize: 10,
          color: Cesium.Color.YELLOW,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
        },
      });

      if (profilePoints.length === 2) {
        analyzeProfile(profilePoints[0], profilePoints[1]);
        profileHandler.destroy();
        profileHandler = null;
        profileAnalysisActive.value = false;
      }
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  profileHandler.setInputAction(() => {
    if (profileHandler) {
      profileHandler.destroy();
      profileHandler = null;
    }
    profilePoints = [];
    viewer.entities.removeById("profile_start");
    viewer.entities.removeById("profile_end");
    profileAnalysisActive.value = false;
  }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);
}

// 爆管分析
const burstAnalysisActive = ref(false);
function startBurstAnalysis() {
  if (!viewer || !pipelineData) {
    console.error("Viewer or pipeline data not initialized");
    return;
  }

  burstAnalysisActive.value = !burstAnalysisActive.value;
  if (!burstAnalysisActive.value) {
    resetEntityStyles();
    return;
  }

  const burstPipe = pipelineData.features.find(
    (f) => f.geometry.type === "LineString"
  );
  if (!burstPipe) {
    console.warn("No pipeline found for burst analysis");
    return;
  }

  const affectedNodes = new Set(burstPipe.properties.node_ids);
  const affectedPipes = [burstPipe.properties.id];

  pipelineData.features.forEach((feature) => {
    if (
      feature.geometry.type === "LineString" &&
      feature.properties.id !== burstPipe.properties.id
    ) {
      const nodeIds = feature.properties.node_ids;
      if (nodeIds.some((id) => affectedNodes.has(id))) {
        affectedPipes.push(feature.properties.id);
        nodeIds.forEach((id) => affectedNodes.add(id));
      }
    }
  });

  pipelineEntities.forEach((entity) => {
    if (affectedNodes.has(entity.id)) {
      entity.point.color = Cesium.Color.RED;
      entity.point.outlineColor = Cesium.Color.YELLOW;
    } else if (affectedPipes.includes(entity.id)) {
      entity.polyline.material = Cesium.Color.RED.withAlpha(0.9);
    }
  });

  console.log(
    `爆管分析完成：受影响节点 ${affectedNodes.size} 个，管线 ${affectedPipes.length} 条`
  );
}

// 连通性分析
function startConnectivityAnalysis() {
  if (!pipelineData) {
    console.error("Pipeline data not initialized");
    return;
  }

  const graph = {};
  pipelineData.features.forEach((feature) => {
    if (feature.geometry.type === "Point") {
      graph[feature.properties.id] = new Set();
    }
  });
  pipelineData.features.forEach((feature) => {
    if (feature.geometry.type === "LineString") {
      const nodeIds = feature.properties.node_ids;
      for (let i = 0; i < nodeIds.length - 1; i++) {
        graph[nodeIds[i]].add(nodeIds[i + 1]);
        graph[nodeIds[i + 1]].add(nodeIds[i]);
      }
    }
  });

  const visited = new Set();
  const components = [];
  function dfs(node, component) {
    visited.add(node);
    component.add(node);
    for (const neighbor of graph[node]) {
      if (!visited.has(neighbor)) {
        dfs(neighbor, component);
      }
    }
  }

  for (const node in graph) {
    if (!visited.has(node)) {
      const component = new Set();
      dfs(node, component);
      components.push(component);
    }
  }

  resetEntityStyles();
  components.forEach((component, index) => {
    const color = Cesium.Color.fromRandom({ alpha: 0.7 });
    component.forEach((nodeId) => {
      const entity = pipelineEntities.find((e) => e.id === nodeId);
      if (entity && entity.point) {
        entity.point.color = color;
        entity.point.outlineColor = Cesium.Color.BLACK;
      }
    });
    pipelineData.features.forEach((feature) => {
      if (feature.geometry.type === "LineString") {
        const nodeIds = feature.properties.node_ids;
        if (nodeIds.some((id) => component.has(id))) {
          const entity = pipelineEntities.find(
            (e) => e.id === feature.properties.id
          );
          if (entity && entity.polyline) {
            entity.polyline.material = color;
          }
        }
      }
    });
  });

  const description =
    `连通性分析完成：共发现 ${components.length} 个连通子图。\n` +
    components
      .map(
        (comp, idx) =>
          `子图 ${idx + 1} 包含 ${comp.size} 个节点: ${Array.from(comp).join(
            ", "
          )}`
      )
      .join("\n");
  console.log(description);
}

// 火灾险情模拟
function computeModelMatrix(position) {
  const center = Cesium.Cartesian3.fromDegrees(
    position.lon,
    position.lat,
    position.alt
  );
  const matrix = Cesium.Transforms.eastNorthUpToFixedFrame(center);
  return matrix;
}

function computeEmitterModelMatrix() {
  const hpr = Cesium.HeadingPitchRoll.fromDegrees(0, 0, 0);
  const trs = new Cesium.TranslationRotationScale();
  trs.translation = Cesium.Cartesian3.fromElements(0, 0, 0);
  trs.rotation = Cesium.Quaternion.fromHeadingPitchRoll(hpr);
  const result = Cesium.Matrix4.fromTranslationRotationScale(trs);
  return result;
}

function startFireHazard() {
  if (!viewer || !pipelineData) {
    console.error("Viewer or pipeline data not initialized");
    return;
  }

  fireActive.value = true;

  // 随机选择一条管线作为火灾位置
  const targetPipe = pipelineData.features.find(
    (f) => f.geometry.type === "LineString"
  );
  if (!targetPipe) {
    console.warn("No pipeline found for fire hazard simulation");
    fireActive.value = false;
    return;
  }

  const nodeIds = targetPipe.properties.node_ids;
  const startNode = pipelineData.nodeMap[nodeIds[0]];
  firePosition = {
    lon: startNode.coords[0],
    lat: startNode.coords[1],
    alt: startNode.elevation || 0,
  };

  // 创建粒子系统
  fireParticleSystem = new Cesium.ParticleSystem({
    image: "http://localhost:8888/image/fire.png",
    startColor: Cesium.Color.RED.withAlpha(0.1),
    endColor: Cesium.Color.YELLOW.withAlpha(0.5),
    startScale: 10,
    endScale: 5,
    minimumParticleLife: 1.5,
    maximumParticleLife: 2,
    minimumSpeed: 29,
    maximumSpeed: 30,
    imageSize: new Cesium.Cartesian2(1, 1),
    sizeInMeters: true,
    emissionRate: 100,
    emitter: new Cesium.CircleEmitter(10.0),
    modelMatrix: computeModelMatrix(firePosition),
    emitterModelMatrix: computeEmitterModelMatrix(),
  });

  viewer.scene.primitives.add(fireParticleSystem);

  // 调整视角
  viewer.camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(
      firePosition.lon,
      firePosition.lat,
      300
    ),
    orientation: {
      heading: Cesium.Math.toRadians(0),
      pitch: Cesium.Math.toRadians(-60),
      roll: 0,
    },
  });

  // 设置点击事件处理器
  fireHandler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  fireHandler.setInputAction((click) => {
    const pickedObject = viewer.scene.pick(click.position);
    if (pickedObject && pickedObject.id && pickedObject.id.point) {
      const entity = pickedObject.id;
      const nodePosition = entity.position.getValue(Cesium.JulianDate.now());
      const fireCartesian = Cesium.Cartesian3.fromDegrees(
        firePosition.lon,
        firePosition.lat,
        firePosition.alt
      );
      const distance = Cesium.Cartesian3.distance(nodePosition, fireCartesian);

      if (distance <= 50) {
        // 50米范围内可以控制险情
        stopFireHazard();
        console.log(
          `火灾险情已控制，控制点：${entity.id}，距离：${distance.toFixed(2)}米`
        );
      }
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
}

function stopFireHazard() {
  if (fireParticleSystem) {
    viewer.scene.primitives.remove(fireParticleSystem);
    fireParticleSystem = null;
  }
  if (fireHandler) {
    fireHandler.destroy();
    fireHandler = null;
  }
  fireActive.value = false;
  firePosition = null;
  resetEntityStyles();
}

// 重置实体样式
function resetEntityStyles() {
  pipelineEntities.forEach((entity) => {
    if (entity.point) {
      entity.point.color = NODE_COLORS[entity.name] || Cesium.Color.WHITE;
      entity.point.outlineColor = Cesium.Color.BLACK;
    }
    if (entity.polyline) {
      entity.polyline.material = flowActive.value
        ? createFlowMaterial(
            PIPE_COLORS[entity.name] || Cesium.Color.GRAY.withAlpha(0.7)
          )
        : PIPE_COLORS[entity.name] || Cesium.Color.GRAY.withAlpha(0.7);
    }
  });
}

// 加载管网数据
const loadPipeline = async () => {
  if (!viewer) {
    console.error("Viewer is not initialized");
    return;
  }

  loadingPipeline.value = true;
  try {
    clearPipeline();

    const url = "http://localhost:8888/3dtiles/2.json";
    const response = await axios.get(url);
    if (!response.data) {
      throw new Error("No data received from server");
    }
    const data = response.data;

    pipelineData = {
      features: data.features,
      nodeMap: {},
    };

    data.features.forEach((feature) => {
      if (feature.geometry.type === "Point") {
        const prop = feature.properties;
        const coords = feature.geometry.coordinates;
        pipelineData.nodeMap[prop.id] = {
          coords: coords,
          elevation: prop.elevation || 0,
        };
      }
    });

    data.features.forEach((feature) => {
      if (feature.geometry.type === "Point") {
        const prop = feature.properties;
        const coords = feature.geometry.coordinates;

        const entity = viewer.entities.add({
          id: prop.id,
          name: prop.type,
          position: Cesium.Cartesian3.fromDegrees(
            coords[0],
            coords[1],
            prop.elevation || 0
          ),
          point: {
            pixelSize: 20,
            color: NODE_COLORS[prop.type] || Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 1,
            show: pipelineVisible.value,
          },
          label: {
            text: prop.id,
            font: "12pt sans-serif",
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            outlineWidth: 2,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            pixelOffset: new Cesium.Cartesian2(0, -10),
            show: pipelineVisible.value,
          },
        });
        pipelineEntities.push(entity);
      }
    });

    data.features.forEach((feature) => {
      if (feature.geometry.type === "LineString") {
        const prop = feature.properties;

        const coords = prop.node_ids
          .map((nodeId) => {
            const node = pipelineData.nodeMap[nodeId];
            if (!node) {
              console.warn(`Node ${nodeId} not found for pipeline ${prop.id}`);
              return null;
            }
            return [node.coords[0], node.coords[1], node.elevation || 0];
          })
          .filter((coord) => coord !== null);

        if (coords.length < 2) {
          console.warn(`Invalid coordinates for pipeline ${prop.id}:`, coords);
          return;
        }

        const description = `
          <p>管线编号: ${prop.id}</p>
          <p>管线类型: ${prop.type}</p>
          <p>材料: ${prop.material}</p>
          <p>管径: ${(prop.diameter * 1000).toFixed(0)} mm</p>
          <p>壁厚: ${(prop.wall_thickness * 1000).toFixed(2)} mm</p>
          <p>长度: ${prop.length.toFixed(2)} m</p>
          <p>安装日期: ${prop.installation_date}</p>
          <p>状态: ${prop.status}</p>
        `;

        const entity = viewer.entities.add({
          id: prop.id,
          name: prop.type,
          polyline: {
            positions: Cesium.Cartesian3.fromDegreesArrayHeights(coords.flat()),
            width: (prop.diameter || 0.1) * 10,
            material:
              PIPE_COLORS[prop.type] || Cesium.Color.GRAY.withAlpha(0.7),
            show: pipelineVisible.value,
          },
          description: description,
        });
        pipelineEntities.push(entity);
      }
    });

    hasPipeline.value = true;
    pipelineStats.value = {
      nodes: data.features.filter((f) => f.geometry.type === "Point").length,
      pipes: data.features.filter((f) => f.geometry.type === "LineString")
        .length,
      lastUpdate: new Date().toLocaleString(),
    };

    if (pipelineEntities.length > 0) {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(111.762, 34.821, 100),
        orientation: {
          heading: Cesium.Math.toRadians(0.0),
          pitch: Cesium.Math.toRadians(-60.0),
          roll: 0.0,
        },
      });
    }
  } catch (error) {
    console.error("Error loading pipeline data:", error);
  } finally {
    loadingPipeline.value = false;
  }
};

// 清除管网
const clearPipeline = () => {
  if (!viewer) return;

  pipelineEntities.forEach((entity) => {
    viewer.entities.remove(entity);
  });
  pipelineEntities = [];
  pipelineData = null;
  hasPipeline.value = false;
  pipelineStats.value = { nodes: 0, pipes: 0, lastUpdate: "" };
  flowActive.value = false;
  profileAnalysisActive.value = false;
  if (profileHandler) {
    profileHandler.destroy();
    profileHandler = null;
  }
  viewer.entities.removeById("profile_start");
  viewer.entities.removeById("profile_end");

  stopFireHazard();

  const chartDom = document.getElementById("profileChart");
  if (chartDom && chartDom.chart) {
    chartDom.chart.destroy();
  }
};

// 切换管网可见性
const togglePipelineVisibility = () => {
  pipelineVisible.value = !pipelineVisible.value;
  pipelineEntities.forEach((entity) => {
    if (entity.point) {
      entity.point.show = pipelineVisible.value;
      entity.label.show = pipelineVisible.value;
    }
    if (entity.polyline) {
      entity.polyline.show = pipelineVisible.value;
    }
  });
};

// 状态管理
const isUndergroundMode = ref(false);
const hasUndergroundContent = ref(false);
let undergroundTool = null;

// 切换地下模式
const toggleUndergroundMode = () => {
  isUndergroundMode.value = !isUndergroundMode.value;
  if (isUndergroundMode.value) {
    if (!undergroundTool) {
      undergroundTool = new UndergroundTool(viewer, (hasContent) => {
        hasUndergroundContent.value = hasContent;
      });
    }
    undergroundTool.clear();
    undergroundTool.startDrawing();
    document.addEventListener("keydown", handleKeyDown);
  } else {
    if (undergroundTool) {
      undergroundTool.stopDrawing();
    }
    document.removeEventListener("keydown", handleKeyDown);
  }
};

// 清除地下内容
const clearUnderground = () => {
  if (undergroundTool) {
    undergroundTool.clear();
    hasUndergroundContent.value = false;
    isUndergroundMode.value = false;
    document.removeEventListener("keydown", handleKeyDown);
  }
};

// 键盘事件处理
const handleKeyDown = (event) => {
  if (event.key === "Escape" || event.key === "Esc") {
    if (undergroundTool && undergroundTool.isDrawing) {
      undergroundTool.clearTempEntities();
      undergroundTool.polygonPoints = [];
      isUndergroundMode.value = false;
      document.removeEventListener("keydown", handleKeyDown);
    }
  }
};

// 组件卸载时清理
onUnmounted(() => {
  clearPipeline();
  if (undergroundTool) {
    undergroundTool.clear();
    undergroundTool = null;
  }
  document.removeEventListener("keydown", handleKeyDown);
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

.param-control {
  background: rgba(0, 0, 0, 0.15);
  padding: 10px;
  border-radius: 4px;
  margin-top: 10px;

  .ant-slider {
    margin: 0;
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

.operation-tips {
  margin-top: 10px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
  line-height: 1.5;
}
</style>
