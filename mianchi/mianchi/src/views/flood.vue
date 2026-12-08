<template>
  <!-- Cesium 场景：全屏铺底 -->
  <div class="scene-holder" ref="sceneEl"></div>

  <!-- 左上：降雨时序参数（简化版，符合论文思路） -->
  <Panel :panelStyle="panelStyleTopLeft" class="panel tl">
    <template #head>降雨时序参数</template>
    <template #content>
      <div class="panel-content">
        <div class="tool-section">
          <div class="section-title">降雨情景</div>
          <div class="tool-buttons four-col">
            <a-button
              v-for="s in scenarios"
              :key="s.name"
              class="tool-btn"
              :type="selectedScenario === s.name ? 'primary' : 'default'"
              size="small"
              @click="selectScenario(s)"
              >{{ s.label }}</a-button
            >
          </div>
        </div>
        <div class="tool-section">
          <div class="section-title">核心参数</div>
          <div class="param-control">
            <div class="param-table">
              <div class="param-row">
                <span class="param-label">重现期 T</span
                ><span class="param-value"
                  ><a-input-number
                    v-model:value="params.T"
                    :min="1"
                    :max="100"
                    size="small"
                    class="input-small"
                  />
                  年</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">降雨历时</span
                ><span class="param-value"
                  ><a-input-number
                    v-model:value="params.duration"
                    :min="60"
                    :max="360"
                    :step="30"
                    size="small"
                    class="input-small"
                  />
                  min</span
                >
              </div>
            </div>
            <div class="computed-note">
              基于徐州市暴雨强度公式（芝加哥雨型）
            </div>
          </div>
        </div>
        <div class="tool-section">
          <div class="section-title">降雨强度</div>
          <div class="param-control">
            <div class="param-table">
              <div class="param-row">
                <span class="param-label">短历时强度</span
                ><span class="param-value num"
                  >{{ intensityShort.toFixed(2) }} mm/min</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">长历时强度</span
                ><span class="param-value num"
                  >{{ intensityLong.toFixed(2) }} mm/min</span
                >
              </div>
            </div>
          </div>
        </div>
        <!-- 高级参数折叠（论文研究用） -->
        <div class="tool-section">
          <a-collapse ghost @change="toggleAdvancedParams">
            <a-collapse-panel
              key="1"
              :header="showAdvancedParams ? '隐藏高级参数' : '显示高级参数'"
            >
              <div class="param-table">
                <div class="param-row">
                  <span class="param-label">雨力 A</span
                  ><span class="param-value"
                    ><a-input-number
                      v-model:value="params.A"
                      :min="10"
                      :max="30"
                      :step="0.1"
                      size="small"
                      class="input-small"
                  /></span>
                </div>
                <div class="param-row">
                  <span class="param-label">重现期修正 c</span
                  ><span class="param-value"
                    ><a-input-number
                      v-model:value="params.c"
                      :min="0.3"
                      :max="1.2"
                      :step="0.01"
                      size="small"
                      class="input-small"
                  /></span>
                </div>
                <div class="param-row">
                  <span class="param-label">历时参数 b</span
                  ><span class="param-value"
                    ><a-input-number
                      v-model:value="params.b"
                      :min="10"
                      :max="30"
                      :step="0.1"
                      size="small"
                      class="input-small"
                  /></span>
                </div>
                <div class="param-row">
                  <span class="param-label">衰减指数 n</span
                  ><span class="param-value"
                    ><a-input-number
                      v-model:value="params.n"
                      :min="0.5"
                      :max="0.9"
                      :step="0.01"
                      size="small"
                      class="input-small"
                  /></span>
                </div>
                <div class="param-row">
                  <span class="param-label">雨峰位置 r</span
                  ><span class="param-value"
                    ><a-input-number
                      v-model:value="params.r"
                      :min="0.3"
                      :max="0.6"
                      :step="0.01"
                      size="small"
                      class="input-small"
                  /></span>
                </div>
              </div>
              <div class="computed-note">
                徐州市本地暴雨强度公式参数（论文研究用）
              </div>
            </a-collapse-panel>
          </a-collapse>
        </div>
      </div>
    </template>
  </Panel>

  <!-- 右上：地表参数（论文研究版：子汇水区+SCS产流模型） -->
  <Panel :panelStyle="panelStyleTopRight" class="panel tr">
    <template #head>地表参数</template>
    <template #content>
      <div class="panel-content">
        <!-- 子汇水区统计 -->
        <div class="tool-section">
          <div class="section-title">研究区域概况</div>
          <div class="param-control">
            <div class="param-table">
              <div class="param-row">
                <span class="param-label">总汇水面积</span
                ><span class="param-value num"
                  >{{ networkStats?.totalArea ?? "-" }} ha</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">子汇水区数量</span
                ><span class="param-value num"
                  >{{
                    CUMT_NETWORK?.nodes?.filter((n) => n.type === "JUNCTION")
                      ?.length || 0
                  }}
                  个</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">平均不透水率</span
                ><span class="param-value num"
                  >{{ networkStats?.avgImperv ?? "-" }} %</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">地形坡度</span
                ><span class="param-value num"
                  >{{ surfaceParams.slopePct }} %</span
                >
              </div>
            </div>
            <div class="computed-note">中国矿业大学南湖校区研究区域</div>
          </div>
        </div>

        <!-- 下垫面特征（论文参数本地化） -->
        <div class="tool-section">
          <div class="section-title">下垫面特征</div>
          <div class="param-control">
            <div class="param-table">
              <div class="param-row">
                <span class="param-label">不透水区曼宁n</span
                ><span class="param-value num">{{
                  surfaceParams.impervN
                }}</span>
              </div>
              <div class="param-row">
                <span class="param-label">透水区曼宁n</span
                ><span class="param-value num">{{ surfaceParams.pervN }}</span>
              </div>
              <div class="param-row">
                <span class="param-label">不透水洼蓄量</span
                ><span class="param-value num"
                  >{{ surfaceParams.depressionImperv }} mm</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">透水洼蓄量</span
                ><span class="param-value num"
                  >{{ surfaceParams.depressionPerv }} mm</span
                >
              </div>
            </div>
            <div class="computed-note">徐州市本地水文学参数</div>
          </div>
        </div>

        <!-- SCS产流模型（论文核心方法） -->
        <div class="tool-section">
          <div class="section-title">SCS产流模型</div>
          <div class="param-control">
            <div class="param-table">
              <div class="param-row">
                <span class="param-label">CN值（曲线数）</span
                ><span class="param-value num">{{ swmmParams.scsCN }}</span>
              </div>
              <div class="param-row">
                <span class="param-label">实时产流量</span
                ><span class="param-value num"
                  >{{ lastRunoff.toFixed(3) }} m³/s</span
                >
              </div>
            </div>
            <div class="computed-note">基于SCS-CN径流曲线计算</div>
          </div>
        </div>

        <!-- 下垫面类型图例 -->
        <div class="tool-section">
          <div class="section-title">下垫面类型</div>
          <div class="legend-inline">
            <span class="legend-item"
              ><span class="legend-icon" style="background: #636363"></span
              >建筑</span
            >
            <span class="legend-item"
              ><span class="legend-icon" style="background: #7f7f7f"></span
              >道路</span
            >
            <span class="legend-item"
              ><span class="legend-icon" style="background: #8dae8c"></span
              >绿地</span
            >
            <span class="legend-item"
              ><span class="legend-icon" style="background: #689fb6"></span
              >水体</span
            >
          </div>
        </div>
      </div>
    </template>
  </Panel>

  <!-- 右下：管网参数（论文研究版：SWMM模型耦合+曼宁公式） -->
  <Panel :panelStyle="panelStyleBottomRight" class="panel br">
    <template #head>管网参数</template>
    <template #content>
      <div class="panel-content">
        <!-- 管网统计 -->
        <div class="tool-section">
          <div class="section-title">管网系统概况</div>
          <div class="param-control">
            <div class="param-table">
              <div class="param-row">
                <span class="param-label">检查井数量</span
                ><span class="param-value num"
                  >{{
                    CUMT_NETWORK?.nodes?.filter((n) => n.type === "JUNCTION")
                      ?.length || 0
                  }}
                  个</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">管段数量</span
                ><span class="param-value num"
                  >{{ CUMT_NETWORK?.conduits?.length || 0 }} 个</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">出水口数量</span
                ><span class="param-value num"
                  >{{
                    CUMT_NETWORK?.nodes?.filter((n) => n.type === "OUTFALL")
                      ?.length || 0
                  }}
                  个</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">管径范围</span
                ><span class="param-value num">0.6 - 2.0 m</span>
              </div>
            </div>
            <div class="computed-note">南湖校区排水管网系统（BIM模型数据）</div>
          </div>
        </div>

        <!-- 管网水力参数（SWMM模型） -->
        <div class="tool-section">
          <div class="section-title">管网水力参数</div>
          <div class="param-control">
            <div class="param-table">
              <div class="param-row">
                <span class="param-label">曼宁糙率 n</span
                ><span class="param-value num">{{
                  hydraulicParams.roughness
                }}</span>
              </div>
              <div class="param-row">
                <span class="param-label">典型管径</span
                ><span class="param-value num"
                  >{{ pipeParams.pipeDiameter }} m</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">管道坡度</span
                ><span class="param-value num"
                  >{{ pipeParams.slopePct }} %</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">检查井地面高程</span
                ><span class="param-value num"
                  >{{ pipeParams.manholeElev }} m</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">溢流临界水深</span
                ><span class="param-value num"
                  >{{ pipeParams.overflowWeir }} m</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">实时管段流量</span
                ><span class="param-value num"
                  >{{ lastPipeFlow.toFixed(3) }} m³/s</span
                >
              </div>
            </div>
            <div class="computed-note">基于曼宁公式水力计算</div>
          </div>
        </div>

        <!-- 断面形状说明 -->
        <div class="tool-section">
          <div class="section-title">管网断面</div>
          <div class="legend-inline">
            <span class="legend-item"
              ><span
                class="legend-icon"
                style="
                  background: #52c41a;
                  border-radius: 50%;
                  width: 12px;
                  height: 12px;
                "
              ></span
              >圆形</span
            >
            <span class="legend-item"
              ><span
                class="legend-icon"
                style="background: #1890ff; width: 14px; height: 10px"
              ></span
              >矩形</span
            >
            <span class="legend-item"
              ><span
                class="legend-icon"
                style="
                  background: #722ed1;
                  border-radius: 40%;
                  width: 12px;
                  height: 10px;
                "
              ></span
              >卵形</span
            >
          </div>
        </div>

        <!-- 论文方法说明 -->
        <div class="tool-section">
          <div class="section-title">计算方法</div>
          <div class="computed-note">
            SWMM + 三维GIS深度动态耦合<br />
            产汇流：SCS-CN模型<br />
            管网水力：曼宁公式
          </div>
        </div>
      </div>
    </template>
  </Panel>

  <!-- 左下：结果展示与运行（论文研究版：动态可视化+结果分析） -->
  <Panel :panelStyle="panelStyleBottomLeft" class="panel bl">
    <template #head>结果展示与运行</template>
    <template #content>
      <div class="panel-content">
        <!-- 降雨过程预览 -->
        <div class="tool-section">
          <div class="section-title">降雨过程</div>
          <div class="rain-preview">
            <div
              v-for="(r, i) in rainRows.slice(0, 5)"
              :key="i"
              class="rain-row"
            >
              <span>{{ r.time }}</span>
              <span>{{ (r.intensity * 60).toFixed(1) }} mm/h</span>
            </div>
            <div v-if="!rainRows.length" class="rain-empty">
              暂无数据，请先选择降雨情景
            </div>
            <div v-if="rainRows.length > 5" class="rain-empty">
              ... 共 {{ rainRows.length }} 条时序数据
            </div>
          </div>
        </div>

        <!-- 模拟控制 -->
        <div class="tool-section">
          <div class="section-title">模拟控制</div>
          <a-button
            type="primary"
            size="small"
            class="tool-btn"
            block
            :loading="running"
            :disabled="!viewerReady"
            @click="runAnalysis"
            >{{
              running
                ? "水力模拟中..."
                : viewerReady
                  ? "开始淹没分析"
                  : "等待三维场景..."
            }}</a-button
          >
          <div class="tool-buttons" style="margin-top: 8px">
            <a-button
              class="tool-btn"
              size="small"
              block
              @click="toggle3DModel"
              >{{ showing3D ? "隐藏建筑模型" : "显示建筑模型" }}</a-button
            >
            <a-button
              class="tool-btn"
              size="small"
              block
              @click="togglePipelineModel"
              >{{ showingPipeline ? "隐藏管网BIM" : "显示管网BIM" }}</a-button
            >
            <a-button
              class="tool-btn"
              size="small"
              block
              @click="toggleNetwork"
              >{{ showingNetwork ? "隐藏管网线" : "显示管网线" }}</a-button
            >
            <a-button
              class="tool-btn"
              size="small"
              block
              @click="clearFlood"
              :disabled="!hasFlood"
              >清除淹没效果</a-button
            >
            <a-button class="tool-btn" size="small" block @click="resetCamera"
              >重置三维视角</a-button
            >
          </div>
        </div>

        <!-- 时间轴动态播放 -->
        <div v-if="hasFlood" class="tool-section">
          <div class="section-title">淹没过程播放</div>
          <div class="playback-bar">
            <a-button size="small" class="play-btn" @click="togglePlayback">
              {{ simPlaying ? "⏸ 暂停" : "▶ 播放" }}
            </a-button>
            <div class="slider-wrap">
              <a-slider
                :value="simCurrentTime"
                :min="0"
                :max="simDuration"
                :step="1"
                :tip-formatter="(v) => Math.floor(v) + ' min'"
                @change="onSliderChange"
              />
            </div>
            <span class="time-label"
              >{{ Math.floor(simCurrentTime) }} / {{ simDuration }} min</span
            >
          </div>
          <div class="speed-row">
            <span class="speed-label">播放速度:</span>
            <a-button
              v-for="s in [1, 2, 5, 10]"
              :key="s"
              size="small"
              :type="simSpeed === s ? 'primary' : 'default'"
              class="speed-btn"
              @click="setSpeed(s)"
              >{{ s }}x</a-button
            >
          </div>
          <div class="realtime-stats">
            <span
              >当前淹没节点: <b>{{ simFloodCountNow }}</b> 个</span
            >
            <span
              >当前最大水深: <b>{{ simMaxDepthNow.toFixed(2) }}</b> m</span
            >
          </div>
        </div>

        <!-- 分析结果（论文版） -->
        <div class="tool-section">
          <div class="section-title">内涝分析结果</div>
          <div class="param-control">
            <div class="param-table">
              <div class="param-row">
                <span class="param-label">淹没节点数</span
                ><span class="param-value num"
                  >{{ result ? result.floodCount : "-" }} 个</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">最大淹没水深</span
                ><span class="param-value num"
                  >{{ result ? result.maxDepth : "-" }} m</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">系统排水效率</span
                ><span
                  class="param-value num"
                  :style="
                    result
                      ? { color: getEfficiencyColor(result.efficiency) }
                      : {}
                  "
                  >{{ result ? result.efficiency + "%" : "-" }}</span
                >
              </div>
              <div class="param-row">
                <span class="param-label">内涝风险等级</span
                ><span
                  class="param-value num"
                  :style="
                    result ? { color: getRiskColor(result.floodCount) } : {}
                  "
                  >{{ result ? getRiskLevel(result.floodCount) : "-" }}</span
                >
              </div>
            </div>
          </div>
          <div v-if="result" class="progress-wrap">
            <a-progress
              :percent="result.efficiency"
              :stroke-color="getEfficiencyColor(result.efficiency)"
              :show-info="false"
              :stroke-width="6"
            />
            <div
              class="progress-label"
              :style="{ color: getEfficiencyColor(result.efficiency) }"
            >
              {{
                result.efficiency >= 80
                  ? "✅ 排水良好"
                  : result.efficiency >= 60
                    ? "⚠️ 排水中等"
                    : "🔴 排水不足"
              }}
            </div>
          </div>
        </div>

        <!-- 三维可视化图例（论文版） -->
        <div class="tool-section">
          <div class="section-title">三维可视化图例</div>
          <div class="legend-inline">
            <span class="legend-item"
              ><span class="legend-icon gold"></span>检查井</span
            >
            <span class="legend-item"
              ><span class="legend-icon red"></span>出水口</span
            >
            <span class="legend-item"
              ><span class="legend-icon line"></span>管网管道</span
            >
            <span class="legend-item"
              ><span class="legend-icon pipe3d"></span>BIM管网模型</span
            >
            <span class="legend-item"
              ><span class="legend-icon flood"></span>淹没积水区</span
            >
          </div>
        </div>

        <!-- 论文方法说明 -->
        <div class="tool-section">
          <div class="section-title">方法说明</div>
          <div class="computed-note">
            SWMM + 三维GIS深度动态耦合<br />
            可视化方法：水满则溢完整物理过程
          </div>
        </div>
      </div>
    </template>
  </Panel>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from "vue";
import { message } from "ant-design-vue";
import axios from "axios";
import * as Cesium from "cesium";
import Panel from "@/components/Panel.vue";
import {
  initViewer,
  setScene,
  changeClimate,
  removeClimate,
  updateClimateParams,
} from "@/cesiumTools/sceneManager";
import { climateOptions } from "@/config/config";
import buildsFs from "@/shader/buildsFs";
import ModelFs from "@/shader/ModelFs";
import {
  CUMT_NETWORK,
  getNetworkStats,
  getNetworkCenter,
} from "@/data/networkData";
import {
  simulateUrbanFloodingTimeSeries,
  generateFloodExtent,
  xuzhouIntensity,
} from "@/utils/floodSimulation";

/* ========== 场景管理 ========== */
const sceneEl = ref(null);
let viewer = null;
let tileset3D = null;
let tilesetPipeline = null;
let networkEntities = [];
let floodEntities = [];

const viewerReady = ref(false);
const showing3D = ref(true);
const showingPipeline = ref(true);
const showingNetwork = ref(false);
const hasFlood = ref(false);
const running = ref(false);
const result = ref(null);

/* ========== BIM 管网模型世界坐标 ========== */
let pipelineCenterWGS84 = null;
let pipelineHalfExtentDeg = null;

/* ========== 时间序列播放状态 ========== */
let simData = null;
const simCurrentTime = ref(0);
const simDuration = ref(180);
const simPlaying = ref(false);
const simSpeed = ref(2);
let animFrameId = null;
let playStartWall = 0;
let playStartSim = 0;
const simFloodCountNow = ref(0);
const simMaxDepthNow = ref(0);

const networkStats = getNetworkStats();

/* ========== 面板样式：四角排布（非画中画），按钮样式与 backup 一致 ========== */
const panelStyleTopLeft = {
  width: "380px",
  height: "500px",
  color: "#fff",
  position: "absolute",
  pointerEvents: "all",
  top: "125px",
  left: "30px",
};
const panelStyleTopRight = {
  width: "380px",
  height: "500px",
  color: "#fff",
  position: "absolute",
  pointerEvents: "all",
  top: "125px",
  right: "30px",
};
const panelStyleBottomLeft = {
  width: "380px",
  height: "calc(100vh - 645px)",
  minHeight: "320px",
  color: "#fff",
  position: "absolute",
  pointerEvents: "all",
  bottom: "300px",
  left: "450px",
};
const panelStyleBottomRight = {
  width: "380px",
  height: "calc(100vh - 645px)",
  minHeight: "320px",
  color: "#fff",
  position: "absolute",
  pointerEvents: "all",
  bottom: "300px",
  right: "450px",
};

/* ========== 降雨情景（徐州市 120min→r=0.42, 180min→r=0.439） ========== */
// 各场景雨势参数设计依据：
// - 2h小雨：短历时小强度降雨，雨滴稀疏，速度慢
// - 3h中雨：中等待遇中等强度降雨
// - 4h大雨：较长历时较强降雨，雨滴密集，速度较快
// - 暴雨：短历时高强度降雨，雨滴大而密集，速度快
const scenarios = [
  {
    name: "small",
    label: "2h",
    A: 16.261,
    duration: 120,
    r: 0.42,
    rainIntensity: 0.2,
    rainSpeed: 1.0,
    rainDensity: 0.5,
    rippleIntensity: 0.3,
  },
  {
    name: "medium",
    label: "3h",
    A: 16.261,
    duration: 180,
    r: 0.439,
    rainIntensity: 0.35,
    rainSpeed: 1.4,
    rainDensity: 0.8,
    rippleIntensity: 0.5,
  },
  {
    name: "large",
    label: "4h",
    A: 16.261,
    duration: 240,
    r: 0.44,
    rainIntensity: 0.55,
    rainSpeed: 1.8,
    rainDensity: 1.2,
    rippleIntensity: 0.7,
  },
  {
    name: "storm",
    label: "暴雨",
    A: 16.261,
    duration: 180,
    r: 0.439,
    rainIntensity: 0.75,
    rainSpeed: 2.2,
    rainDensity: 1.5,
    rippleIntensity: 0.85,
  },
];
const selectedScenario = ref("medium");
const showAdvancedParams = ref(false);

// 徐州市暴雨强度公式 + 芝加哥雨型参数（官方发布值）
const params = reactive({
  A: 16.261,
  c: 0.679,
  b: 17.1,
  n: 0.707,
  T: 2, // 重现期(年)
  duration: 180,
  r: 0.439, // 180min时 r=0.439
});

const swmmParams = reactive({
  reportStep: 5,
  runoffCoeff: 0.85,
  scsCN: 88,
});

const hydraulicParams = reactive({
  roughness: 0.013,
  slope: 0.003,
});

const surfaceParams = reactive({
  effectiveWidth: 180,
  slopePct: 1.2,
  impervN: 0.013,
  pervN: 0.24,
  depressionImperv: 1.5,
  depressionPerv: 7.0,
});

const pipeParams = reactive({
  manholeElev: 27.35,
  maxDepth: 3.0,
  initialDepth: 0.0,
  overflowWeir: 0.5,
  catchmentArea: 50,
  outletElev: 24.0,
  outletType: "FREE",
  pipeLength: 220,
  slopePct: 0.8,
  inletDepth: 0.8,
  outletDepth: 0.0,
  initialFlow: 0.0,
  maxFlow: 0.0,
  pipeDiameter: 0.8,
  shape: "CIRCULAR",
  holes: 1,
});

const lastRunoff = ref(0);
const lastPipeFlow = ref(0);

const intensityShort = computed(() => xuzhouIntensity(120, params.T));
const intensityLong = computed(() =>
  xuzhouIntensity(params.duration, params.T),
);

// 降雨时序数据
const rainRows = ref([]);

function selectScenario(s) {
  selectedScenario.value = s.name;
  params.A = s.A;
  params.duration = s.duration;
  params.r = s.r;

  // 如果已经在显示雨效果，动态更新参数
  if (running.value || hasFlood.value) {
    // 更新雨水特效参数
    updateClimateParams(viewer, {
      intensity: s.rainIntensity,
      speed: s.rainSpeed,
      density: s.rainDensity,
    });
    // 更新涟漪强度
    setRainRippleIntensity(s.rippleIntensity);
    message.success(
      `已切换为${s.label}：雨势${s.rainIntensity * 100}%，涟漪${s.rippleIntensity * 100}%`,
    );
  } else {
    message.success(`已选择${s.label}降雨情景`);
  }

  // 生成降雨时序
  rainRows.value = generateRainfall();
}

function toggleAdvancedParams(key) {
  showAdvancedParams.value = !showAdvancedParams.value;
}

/* ========== 场景初始化 ========== */
onMounted(async () => {
  // 生成初始降雨时序数据
  rainRows.value = generateRainfall();

  try {
    viewer = initViewer(sceneEl.value);

    // ⚠️ 先设置相机控制，再调用setScene
    const controller = viewer.scene.screenSpaceCameraController;
    controller.enableRotate = true;
    controller.enableZoom = true;
    controller.enableTilt = true;
    controller.enableLook = true;
    controller.enableTranslate = true;
    controller.enableInputs = true;
    controller.minimumZoomDistance = 10;
    controller.maximumZoomDistance = 50000000;

    // 禁用地形碰撞检测（重要！）
    viewer.scene.screenSpaceCameraController.enableCollisionDetection = false;

    // 开启地形深度测试，水面与地形正确交互
    viewer.scene.globe.depthTestAgainstTerrain = true;

    // 然后调用setScene（但不让它覆盖相机设置）
    // setScene(viewer) // 暂时注释，避免覆盖相机设置

    // 手动设置场景（不影响相机）
    viewer.scene.sun.show = false;
    viewer.scene.moon.show = false;
    viewer.cesiumWidget.creditContainer.style.display = "none";

    // 存储viewer到全局，方便调试
    window.floodViewer = viewer;
    viewerReady.value = true;

    console.log("✅ 相机控制已启用（优先级最高）");
    console.log("💡 测试：左键拖动地球应该能旋转");

    // 再次确认相机控制（延迟确认）
    setTimeout(() => {
      const ctrl = viewer.scene.screenSpaceCameraController;
      if (!ctrl.enableRotate) {
        ctrl.enableRotate = true;
        ctrl.enableZoom = true;
        ctrl.enableTilt = true;
        ctrl.enableLook = true;
        ctrl.enableTranslate = true;
        ctrl.enableInputs = true;
        ctrl.enableCollisionDetection = false;
        console.log("⚠️ 相机控制被重置，已重新启用");
      } else {
        console.log("✅ 相机控制状态正常");
      }
    }, 1000);

    // 加载矿大3D模型
    await load3DModel();

    // 加载管网3D模型（Revit管网）
    await loadPipelineModel();

    // 绘制管网节点（默认隐藏，BIM模型替代）
    drawNetwork();
    networkEntities.forEach((e) => (e.show = false));

    // 飞到BIM管网模型中心
    const center = pipelineCenterWGS84 || getNetworkCenter();
    setTimeout(() => {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(
          center.lon,
          center.lat,
          1500,
        ),
        orientation: {
          heading: Cesium.Math.toRadians(0),
          pitch: Cesium.Math.toRadians(-45),
          roll: 0.0,
        },
        duration: 2,
        complete: () => {
          message.success("场景就绪，可以开始分析");
        },
      });
    }, 300);
  } catch (error) {
    console.error("场景初始化失败:", error);
    viewerReady.value = false;
    message.error("三维场景初始化失败");
  }
});

onUnmounted(() => {
  pausePlayback();
  viewerReady.value = false;
  if (viewer && !viewer.isDestroyed()) {
    try {
      // 关闭雨天效果
      removeClimate(viewer);
      // 关闭雨水涟漪效果
      setRainRippleIntensity(0.0);
      viewer.entities.removeAll();
      viewer.destroy();
    } catch (e) {
      console.warn("Viewer cleanup:", e);
    }
    viewer = null;
  }
});

/* ========== 加载3D模型 ========== */
async function load3DModel() {
  try {
    const modelUrl = "http://localhost:8888/model/kd/tileset.json";

    tileset3D = viewer.scene.primitives.add(
      new Cesium.Cesium3DTileset({
        url: modelUrl,
        maximumScreenSpaceError: 16, // LOD优化：值越大性能越好（默认16）
        maximumMemoryUsage: 512,
        skipLevelOfDetail: true, // 跳过LOD级别加速
        baseScreenSpaceError: 1024, // 基础屏幕空间错误
        skipScreenSpaceErrorFactor: 16,
        skipLevels: 1,
        immediatelyLoadDesiredLevelOfDetail: false,
        loadSiblings: false, // 不加载兄弟瓦片
        cullWithChildrenBounds: true,
      }),
    );

    await tileset3D.readyPromise;

    // 为3D模型添加自定义着色器（支持雨水涟漪和积雪）
    tileset3D.customShader = new Cesium.CustomShader({
      fragmentShaderText: buildsFs,
      vertexShaderText: ModelFs.vs,
      uniforms: {
        u_snowAlpha: {
          value: 0,
          type: Cesium.UniformType.FLOAT,
        },
        u_rainAlpha: {
          value: 0,
          type: Cesium.UniformType.FLOAT,
        },
      },
      varyings: {
        v_normalMC: Cesium.VaryingType.VEC3,
      },
    });

    // 调整模型高度
    const boundingSphere = tileset3D.boundingSphere;
    const cartographic = Cesium.Cartographic.fromCartesian(
      boundingSphere.center,
    );
    const offset = Cesium.Cartesian3.fromRadians(
      cartographic.longitude,
      cartographic.latitude,
      65.0,
    );
    const surface = Cesium.Cartesian3.fromRadians(
      cartographic.longitude,
      cartographic.latitude,
      0.0,
    );
    const translation = Cesium.Cartesian3.subtract(
      offset,
      surface,
      new Cesium.Cartesian3(),
    );
    tileset3D.modelMatrix = Cesium.Matrix4.fromTranslation(translation);

    const m = Cesium.Transforms.eastNorthUpToFixedFrame(surface);
    tileset3D._root.transform = m;

    console.log("矿大3D模型加载成功");
  } catch (error) {
    console.error("3D模型加载失败:", error);
    message.warning("3D模型加载失败，将只显示管网");
  }
}

function toggle3DModel() {
  if (tileset3D) {
    showing3D.value = !showing3D.value;
    tileset3D.show = showing3D.value;
    message.info(showing3D.value ? "已显示3D模型" : "已隐藏3D模型");
  } else {
    message.warning("3D模型未加载");
  }
}

/* ========== 管网3D模型（Revit管网） ========== */
const pipelineScale = 50.0;
const pipelineHeight = 45.0;
const pipelineOffsetEast = 0;
const pipelineOffsetNorth = 0;
const BIM_TARGET_POS = { lon: 117.14155, lat: 34.21559 };

async function loadPipelineModel() {
  try {
    const pipeUrl = "http://localhost:8888/model/guan/tileset.json";

    tilesetPipeline = viewer.scene.primitives.add(
      new Cesium.Cesium3DTileset({
        url: pipeUrl,
        maximumScreenSpaceError: 8,
        maximumMemoryUsage: 256,
        skipLevelOfDetail: false,
      }),
    );

    await tilesetPipeline.readyPromise;

    const modelCenter = tilesetPipeline.boundingSphere.center;

    const enu = Cesium.Transforms.eastNorthUpToFixedFrame(modelCenter);
    const enuInv = Cesium.Matrix4.inverse(enu, new Cesium.Matrix4());

    const nc = BIM_TARGET_POS;
    const targetECEF = Cesium.Cartesian3.fromDegrees(nc.lon, nc.lat, 0);
    const targetInENU = Cesium.Matrix4.multiplyByPoint(
      enuInv,
      targetECEF,
      new Cesium.Cartesian3(),
    );

    const scaleM = Cesium.Matrix4.fromUniformScale(
      pipelineScale,
      new Cesium.Matrix4(),
    );
    const translateM = Cesium.Matrix4.fromTranslation(
      new Cesium.Cartesian3(
        targetInENU.x + pipelineOffsetEast,
        targetInENU.y + pipelineOffsetNorth,
        pipelineHeight,
      ),
      new Cesium.Matrix4(),
    );

    const localTransform = new Cesium.Matrix4();
    Cesium.Matrix4.multiply(translateM, scaleM, localTransform);

    const temp = new Cesium.Matrix4();
    Cesium.Matrix4.multiply(localTransform, enuInv, temp);
    Cesium.Matrix4.multiply(enu, temp, temp);

    tilesetPipeline.modelMatrix = temp;

    const mPerDegLon = 111320 * Math.cos((nc.lat * Math.PI) / 180);
    const mPerDegLat = 111320;
    pipelineCenterWGS84 = {
      lon: nc.lon + pipelineOffsetEast / mPerDegLon,
      lat: nc.lat + pipelineOffsetNorth / mPerDegLat,
      elevation: pipelineHeight,
    };
    const bsRadius =
      tilesetPipeline.boundingSphere.radius * pipelineScale * 0.5;
    pipelineHalfExtentDeg = {
      lon: bsRadius / mPerDegLon,
      lat: bsRadius / mPerDegLat,
    };

    console.log(
      `管网3D模型加载成功 (缩放=${pipelineScale}, 中心=${pipelineCenterWGS84.lon.toFixed(5)},${pipelineCenterWGS84.lat.toFixed(5)})`,
    );
  } catch (error) {
    console.error("管网3D模型加载失败:", error);
    message.warning("管网3D模型加载失败");
  }
}

function togglePipelineModel() {
  if (tilesetPipeline) {
    showingPipeline.value = !showingPipeline.value;
    tilesetPipeline.show = showingPipeline.value;
    message.info(showingPipeline.value ? "已显示管网模型" : "已隐藏管网模型");
  } else {
    message.warning("管网3D模型未加载");
  }
}

/* ========== 管网可视化 ========== */
function drawNetwork() {
  if (!viewer || viewer.isDestroyed()) return;
  const { nodes, conduits } = CUMT_NETWORK;

  // 绘制节点
  nodes.forEach((n) => {
    const e = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(n.x, n.y, n.elevation),
      point: {
        pixelSize: n.type === "JUNCTION" ? 8 : 12,
        color:
          n.type === "JUNCTION"
            ? Cesium.Color.GOLD.withAlpha(0.9)
            : Cesium.Color.RED.withAlpha(0.9),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        heightReference: Cesium.HeightReference.NONE,
      },
      label: {
        text: n.name,
        font: "11px sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -10),
        heightReference: Cesium.HeightReference.NONE,
      },
    });
    networkEntities.push(e);
  });

  // 绘制管道
  conduits.forEach((c) => {
    const from = nodes.find((n) => n.name === c.fromNode);
    const to = nodes.find((n) => n.name === c.toNode);
    if (from && to) {
      const e = viewer.entities.add({
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArrayHeights([
            from.x,
            from.y,
            from.elevation,
            to.x,
            to.y,
            to.elevation,
          ]),
          width: 3,
          material: new Cesium.PolylineGlowMaterialProperty({
            color: Cesium.Color.CYAN.withAlpha(0.8),
            glowPower: 0.2,
            taperPower: 0.5,
          }),
          clampToGround: false,
        },
      });
      networkEntities.push(e);
    }
  });
}

function toggleNetwork() {
  showingNetwork.value = !showingNetwork.value;
  networkEntities.forEach((e) => (e.show = showingNetwork.value));
  message.info(showingNetwork.value ? "已显示管网" : "已隐藏管网");
}

/* ========== 雨水涟漪控制 ========== */
function setRainRippleIntensity(intensity) {
  if (tileset3D && tileset3D.customShader) {
    tileset3D.customShader.uniforms.u_rainAlpha.value = intensity;
  }
}

/* ========== 获取当前选中场景的配置 ========== */
function getCurrentScenarioConfig() {
  return (
    scenarios.find((s) => s.name === selectedScenario.value) || scenarios[1]
  );
}

/* ========== 淹没分析（时间序列版本） ========== */
async function runAnalysis() {
  if (running.value) return;
  if (!viewer || viewer.isDestroyed()) {
    message.error("三维场景未就绪，请等待地图加载完成后再试");
    return;
  }

  running.value = true;
  result.value = null;
  pausePlayback();
  clearFloodEntities();
  simData = null;
  simCurrentTime.value = 0;

  // 获取当前场景配置
  const config = getCurrentScenarioConfig();

  // 启用雨天效果，并传入场景参数
  const rainOption = climateOptions.find((c) => c.value === "rain");
  if (rainOption) {
    changeClimate(viewer, rainOption, {
      intensity: config.rainIntensity,
      speed: config.rainSpeed,
      density: config.rainDensity,
    });
  }

  // 启用雨水涟漪效果，使用场景对应的强度
  setRainRippleIntensity(config.rippleIntensity);
  message.info(
    `已开启${config.label}场景：雨势${config.rainIntensity * 100}%，涟漪${config.rippleIntensity * 100}%`,
  );

  try {
    message.loading("采样地形高程数据...", 0);
    await sampleTerrainForNodes();
    await sleep(300);

    message.destroy();
    message.loading("基于芝加哥雨型计算降雨过程...", 0);
    await sleep(400);
    message.destroy();
    message.loading("时间序列水力模拟中...", 0);
    await sleep(400);

    const simulationResult = simulateUrbanFloodingTimeSeries({
      rainfall: {
        A: params.A,
        c: params.c,
        b: params.b,
        n: params.n,
        T: params.T,
        duration: params.duration,
        r: params.r,
        stormMode: selectedScenario.value === "storm",
      },
      network: CUMT_NETWORK,
      params: {
        reportStep: swmmParams.reportStep,
        runoffCoeff: swmmParams.runoffCoeff,
        roughness: hydraulicParams.roughness,
        slope: hydraulicParams.slope,
      },
    });

    message.destroy();

    simData = simulationResult;
    simDuration.value = simulationResult.duration;
    lastRunoff.value = simulationResult.totalRunoff || 0;
    lastPipeFlow.value = simulationResult.totalPipeFlow || 0;

    if (simulationResult.floodedNodes.length > 0) {
      drawFloodTimeSeries(simulationResult.floodedNodes);
      computeResult(simulationResult.floodedNodes);
      simCurrentTime.value = 0;
      startPlayback();
      message.success(
        `模拟完成！发现${simulationResult.floodedNodes.length}个淹没节点，最大深度${simulationResult.maxDepth.toFixed(2)}m，点击播放查看过程`,
        5,
      );
    } else {
      message.info("当前降雨条件下未发生淹没");
    }

    // 将模拟记录同步到管理后台（不影响主流程）
    try {
      await axios.post("http://localhost:8082/admin/simulations/record", {
        rainDuration: params.duration,
        rainIntensity: xuzhouIntensity(params.T, params.duration),
        returnPeriod: params.T,
        floodedCount: simulationResult.floodedNodes.length,
        maxDepth: simulationResult.maxDepth,
        totalRunoff: simulationResult.totalRunoff || 0,
      });
    } catch (_) {
      /* 管理后台未启动时静默忽略 */
    }
  } catch (e) {
    console.error("模拟失败:", e);
    message.error("模拟失败: " + e.message);
  } finally {
    running.value = false;
  }
}

// 辅助函数：延迟
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateRainfall() {
  const { A, c, b, n, T, duration, r } = params;
  const step = 5;
  const steps = Math.floor(duration / step);
  const t_peak = duration * r;
  const lgT = Math.log10(Math.max(1, T));
  const coef = A * (1 + c * lgT);

  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i * step;
    let val = 0;

    if (t < t_peak) {
      const t1 = t_peak - t || 0.001;
      val = (coef * (((1 - n) / r) * t1 + b)) / Math.pow(t1 / r + b, n + 1);
    } else {
      const t2 = t - t_peak || 0.001;
      val =
        (coef * (((1 - n) / (1 - r)) * t2 + b)) /
        Math.pow(t2 / (1 - r) + b, n + 1);
    }

    return {
      date: getDate(),
      time: getTime(t),
      intensity: val / 60,
    };
  });
}

function parseReport(rpt) {
  const floods = [];
  const match = rpt.match(/Node Flooding Summary[\s\S]*?(?=\n\n|\*\*\*|$)/);
  if (!match) return floods;

  const lines = match[0].split("\n");
  for (let i = 3; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith("-")) continue;

    const parts = line.split(/\s+/);
    if (parts.length >= 6) {
      const name = parts[0];
      const depth = parseFloat(parts[5]);
      const vol = parseFloat(parts[4]) || 0;

      if (depth > 0) {
        const node = CUMT_NETWORK.nodes.find((n) => n.name === name);
        if (node) {
          floods.push({
            name,
            lon: node.x,
            lat: node.y,
            elev: node.elevation,
            depth,
            vol,
          });
        }
      }
    }
  }

  return floods;
}

/* ========== 地形采样 ========== */
let terrainElevations = {};

async function sampleTerrainForNodes() {
  if (!viewer || !viewer.terrainProvider) return;
  const positions = [];
  const nodeNames = [];
  const { nodes } = CUMT_NETWORK;
  nodes.forEach((n) => {
    if (n.type !== "JUNCTION") return;
    const mapped = mapNodeToBIM(n.x, n.y);
    positions.push(Cesium.Cartographic.fromDegrees(mapped.lon, mapped.lat));
    nodeNames.push(n.name);
  });
  if (pipelineCenterWGS84) {
    positions.push(
      Cesium.Cartographic.fromDegrees(
        pipelineCenterWGS84.lon,
        pipelineCenterWGS84.lat,
      ),
    );
    nodeNames.push("__center__");
  }
  try {
    const sampled = await Cesium.sampleTerrainMostDetailed(
      viewer.terrainProvider,
      positions,
    );
    sampled.forEach((c, i) => {
      terrainElevations[nodeNames[i]] = c.height || 0;
    });
    console.log("地形采样完成:", terrainElevations);
  } catch (e) {
    console.warn("地形采样失败，使用默认高度:", e);
  }
}

function getTerrainElev(nodeId) {
  if (terrainElevations[nodeId] != null) return terrainElevations[nodeId];
  if (terrainElevations["__center__"] != null)
    return terrainElevations["__center__"];
  return pipelineCenterWGS84 ? pipelineCenterWGS84.elevation : 45;
}

/* ========== 动态淹没可视化（Polygon + extrudedHeight + 时间序列） ========== */

function getDepthAtTime(nodeId, time) {
  if (!simData || !simData.nodeTimeSeries[nodeId]) return 0;
  const ts = simData.nodeTimeSeries[nodeId];
  if (ts.length === 0) return 0;
  if (time <= ts[0].time) return ts[0].floodDepth;
  if (time >= ts[ts.length - 1].time) return ts[ts.length - 1].floodDepth;
  for (let i = 1; i < ts.length; i++) {
    if (time <= ts[i].time) {
      const t0 = ts[i - 1],
        t1 = ts[i];
      const ratio = (time - t0.time) / (t1.time - t0.time);
      return t0.floodDepth + (t1.floodDepth - t0.floodDepth) * ratio;
    }
  }
  return 0;
}

function mapNodeToBIM(nodeLon, nodeLat) {
  return { lon: nodeLon, lat: nodeLat };
}

function hashNoise(a, b) {
  return (((Math.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1) + 1) % 1;
}

function getNodeConnections(nodeId) {
  return CUMT_NETWORK.conduits.filter(
    (c) => c.fromNode === nodeId || c.toNode === nodeId,
  );
}

function getDownstreamDir(nodeId) {
  const c = CUMT_NETWORK.conduits.find((cd) => cd.fromNode === nodeId);
  if (!c) return null;
  const to = CUMT_NETWORK.nodes.find((n) => n.name === c.toNode);
  const from = CUMT_NETWORK.nodes.find((n) => n.name === c.fromNode);
  if (!to || !from) return null;
  const p1 = mapNodeToBIM(from.x, from.y);
  const p2 = mapNodeToBIM(to.x, to.y);
  const dx = p2.lon - p1.lon,
    dy = p2.lat - p1.lat;
  const len = Math.sqrt(dx * dx + dy * dy);
  return len > 0 ? { dx: dx / len, dy: dy / len } : null;
}

function generateFloodPolygon(
  centerLon,
  centerLat,
  baseRadiusM,
  seed,
  elongDir,
) {
  const numVerts = 16;
  const mPerDegLon = 111320 * Math.cos((centerLat * Math.PI) / 180);
  const mPerDegLat = 111320;
  const coords = [];
  const elongRatio = 1.5;
  let flowAngle = 0;
  if (elongDir) flowAngle = Math.atan2(elongDir.dy, elongDir.dx);

  for (let i = 0; i < numVerts; i++) {
    const angle = (i / numVerts) * Math.PI * 2;
    const noise1 = hashNoise(seed, i);
    const noise2 = hashNoise(seed + 7.3, i * 2.1);
    const jitter = 0.6 + noise1 * 0.55 + noise2 * 0.25;
    const relAngle = angle - flowAngle;
    const elong = 1.0 + (elongRatio - 1.0) * Math.abs(Math.cos(relAngle));
    const r = baseRadiusM * jitter * elong;
    coords.push(
      centerLon + (Math.cos(angle) * r) / mPerDegLon,
      centerLat + (Math.sin(angle) * r) / mPerDegLat,
    );
  }
  return coords;
}

function generatePipeCorridor(p1, p2, baseWidthM, seed) {
  const mPerDeg = 111320;
  const dx = p2.lon - p1.lon,
    dy = p2.lat - p1.lat;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < 1e-9) return null;
  const nx = -dy / len,
    ny = dx / len;
  const segments = 6;
  const left = [],
    right = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const midLon = p1.lon + dx * t;
    const midLat = p1.lat + dy * t;
    const bulge = Math.sin(t * Math.PI);
    const noise = hashNoise(seed + i * 3.7, t * 11.3);
    const w = baseWidthM * (0.8 + noise * 0.5 + bulge * 0.6);
    const offsetLon = (nx * w) / mPerDeg;
    const offsetLat = (ny * w) / mPerDeg;
    left.push(midLon + offsetLon, midLat + offsetLat);
    right.unshift(midLon - offsetLon, midLat - offsetLat);
  }
  return [...left, ...right];
}

function makeWaterColor(nodeId, posLon, posLat) {
  return new Cesium.CallbackProperty(() => {
    const curDepth = getDepthAtTime(nodeId, simCurrentTime.value);
    if (curDepth < 0.01) return Cesium.Color.TRANSPARENT;
    const t = Date.now() * 0.001;
    const w1 = 0.03 * Math.sin(t * 2.2 + posLon * 300);
    const w2 = 0.02 * Math.cos(t * 1.7 + posLat * 400);
    const df = Math.min(1, curDepth / 1.5);
    return new Cesium.Color(
      0.04 + 0.08 * df,
      0.25 + 0.2 * (1 - df),
      0.82 + 0.12 * df,
      (0.28 + 0.42 * df + w1 + w2) * Math.min(1, curDepth / 0.03),
    );
  }, false);
}

function drawFloodTimeSeries(floodedNodes) {
  if (!viewer || viewer.isDestroyed() || !simData) return;
  clearFloodEntities();

  const depthScale = 10;

  const nodePositions = {};
  floodedNodes.forEach((f) => {
    const nodeId = f.nodeId || f.nodeName || f.name;
    nodePositions[nodeId] = mapNodeToBIM(f.location.lon, f.location.lat);
  });

  floodedNodes.forEach((f, idx) => {
    const nodeId = f.nodeId || f.nodeName || f.name;
    const pos = nodePositions[nodeId];
    const groundH = getTerrainElev(nodeId);
    const conns = getNodeConnections(nodeId);
    const connScale = 1 + conns.length * 0.25;
    const baseRadius = (60 + (f.area || 5) * 7) * connScale;
    const elongDir = getDownstreamDir(nodeId);
    const seed = idx * 17.3 + 5.1;

    const polyCoords = generateFloodPolygon(
      pos.lon,
      pos.lat,
      baseRadius,
      seed,
      elongDir,
    );

    const waterTopProp = new Cesium.CallbackProperty(() => {
      const d = getDepthAtTime(nodeId, simCurrentTime.value);
      return groundH + Math.max(0, d * depthScale);
    }, false);

    const outlineProp = new Cesium.CallbackProperty(() => {
      const d = getDepthAtTime(nodeId, simCurrentTime.value);
      if (d < 0.01) return Cesium.Color.TRANSPARENT;
      const t = Date.now() * 0.002;
      return new Cesium.Color(0.15, 0.85, 0.95, 0.25 + 0.15 * Math.sin(t));
    }, false);

    const labelProp = new Cesium.CallbackProperty(() => {
      const d = getDepthAtTime(nodeId, simCurrentTime.value);
      if (d < 0.02) return "";
      return `${nodeId}  ${d.toFixed(2)}m`;
    }, false);

    const pool = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(pos.lon, pos.lat, groundH + 5),
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray(polyCoords),
        height: groundH,
        extrudedHeight: waterTopProp,
        material: new Cesium.ColorMaterialProperty(
          makeWaterColor(nodeId, pos.lon, pos.lat),
        ),
        outline: true,
        outlineColor: outlineProp,
        outlineWidth: 1,
      },
      label: {
        text: labelProp,
        font: "13px sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        pixelOffset: new Cesium.Cartesian2(0, -24),
        heightReference: Cesium.HeightReference.NONE,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
    floodEntities.push(pool);
  });

  const { conduits, nodes } = CUMT_NETWORK;
  conduits.forEach((c, ci) => {
    const fromFlood = floodedNodes.find(
      (f) => (f.nodeId || f.name) === c.fromNode,
    );
    const toFlood = floodedNodes.find((f) => (f.nodeId || f.name) === c.toNode);
    if (!fromFlood && !toFlood) return;
    const fromNode = nodes.find((n) => n.name === c.fromNode);
    const toNode = nodes.find((n) => n.name === c.toNode);
    if (!fromNode || !toNode) return;

    const p1 = mapNodeToBIM(fromNode.x, fromNode.y);
    const p2 = mapNodeToBIM(toNode.x, toNode.y);
    const nid1 = c.fromNode,
      nid2 = c.toNode;
    const h1 = getTerrainElev(nid1);
    const h2 = getTerrainElev(nid2);
    const corridorH = Math.min(h1, h2);
    const pipeWidthM = (c.diameter || 0.8) * 55;
    const seed = ci * 13.7 + 99.1;
    const corridor = generatePipeCorridor(p1, p2, pipeWidthM, seed);
    if (!corridor) return;

    const stripColorProp = new Cesium.CallbackProperty(() => {
      const d1 = getDepthAtTime(nid1, simCurrentTime.value);
      const d2 = getDepthAtTime(nid2, simCurrentTime.value);
      const avgD = Math.max(d1, d2) * 0.55;
      if (avgD < 0.01) return Cesium.Color.TRANSPARENT;
      const t = Date.now() * 0.001;
      const flow = 0.03 * Math.sin(t * 3.5 + ci * 2.1);
      const df = Math.min(1, avgD / 1.2);
      return new Cesium.Color(
        0.03 + 0.05 * df,
        0.22 + 0.22 * (1 - df),
        0.85 + 0.1 * df,
        (0.18 + 0.35 * df + flow) * Math.min(1, avgD / 0.03),
      );
    }, false);

    const stripTopProp = new Cesium.CallbackProperty(() => {
      const d1 = getDepthAtTime(nid1, simCurrentTime.value);
      const d2 = getDepthAtTime(nid2, simCurrentTime.value);
      return corridorH + Math.max(0, Math.max(d1, d2) * 0.4 * depthScale);
    }, false);

    const strip = viewer.entities.add({
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray(corridor),
        height: corridorH,
        extrudedHeight: stripTopProp,
        material: new Cesium.ColorMaterialProperty(stripColorProp),
        outline: false,
      },
    });
    floodEntities.push(strip);
  });

  hasFlood.value = true;
}

function updateSimStats() {
  if (!simData) return;
  const t = simCurrentTime.value;
  let count = 0,
    maxD = 0;
  simData.floodedNodes.forEach((f) => {
    const d = getDepthAtTime(f.nodeId || f.name, t);
    if (d >= 0.05) {
      count++;
      if (d > maxD) maxD = d;
    }
  });
  simFloodCountNow.value = count;
  simMaxDepthNow.value = maxD;
}

/* ========== 时间轴播放器 ========== */
function startPlayback() {
  if (simPlaying.value) return;
  simPlaying.value = true;
  playStartWall = performance.now();
  playStartSim = simCurrentTime.value;
  animFrameId = requestAnimationFrame(playTick);
}

function pausePlayback() {
  simPlaying.value = false;
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
}

function togglePlayback() {
  simPlaying.value ? pausePlayback() : startPlayback();
}

function setSpeed(s) {
  simSpeed.value = s;
}

function playTick(now) {
  if (!simPlaying.value) return;
  const elapsedWall = (now - playStartWall) / 1000;
  const newSimTime = playStartSim + elapsedWall * simSpeed.value;
  if (newSimTime >= simDuration.value) {
    simCurrentTime.value = simDuration.value;
    updateSimStats();
    pausePlayback();
    return;
  }
  simCurrentTime.value = newSimTime;
  updateSimStats();
  animFrameId = requestAnimationFrame(playTick);
}

function onSliderChange(val) {
  simCurrentTime.value = val;
  updateSimStats();
  if (simPlaying.value) {
    playStartWall = performance.now();
    playStartSim = val;
  }
}

function computeResult(floods) {
  const maxDepth = Math.max(...floods.map((f) => f.depth));
  const total = CUMT_NETWORK.nodes.filter((n) => n.type === "JUNCTION").length;
  const efficiency = Math.round((1 - floods.length / total) * 100);
  result.value = {
    floodCount: floods.length,
    maxDepth: maxDepth.toFixed(2),
    efficiency,
  };
}

function clearFloodEntities() {
  pausePlayback();
  if (!viewer || viewer.isDestroyed()) {
    floodEntities.length = 0;
    hasFlood.value = false;
    return;
  }
  floodEntities.forEach((e) => viewer.entities.remove(e));
  floodEntities = [];
  hasFlood.value = false;
}

function clearFlood() {
  clearFloodEntities();
  simData = null;
  simCurrentTime.value = 0;
  result.value = null;
  // 关闭雨天效果
  if (viewer && !viewer.isDestroyed()) {
    removeClimate(viewer);
  }
  // 关闭雨水涟漪效果
  setRainRippleIntensity(0.0);
  message.info("已清除淹没效果");
}

function resetCamera() {
  if (!viewer || viewer.isDestroyed()) return;
  const c = pipelineCenterWGS84 || getNetworkCenter();
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(c.lon, c.lat, 1500),
    orientation: {
      heading: Cesium.Math.toRadians(0),
      pitch: Cesium.Math.toRadians(-45),
      roll: 0.0,
    },
    duration: 1.5,
  });
}

/* ========== 工具函数 ========== */
function getDate() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function getTime(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${pad(h)}:${pad(m)}:00`;
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function getEfficiencyColor(percent) {
  if (percent >= 80) return "#52c41a";
  if (percent >= 60) return "#faad14";
  return "#f5222d";
}

// 论文：内涝风险等级评估
function getRiskColor(count) {
  if (count === 0) return "#52c41a";
  if (count <= 3) return "#faad14";
  if (count <= 10) return "#fa541c";
  return "#f5222d";
}

function getRiskLevel(count) {
  if (count === 0) return "无风险";
  if (count <= 3) return "低风险";
  if (count <= 10) return "中风险";
  return "高风险";
}
</script>

<style lang="scss" scoped>
/* ====== 表格/面板相对页面（视口）定位，不卡在 div 里；Header/Footer 由 App.vue z-index 保证在上层 ====== */
.scene-holder {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 1;
  pointer-events: all;
}
.panel {
  position: fixed;
  z-index: 180;
  pointer-events: all !important;
  :deep(.panelContent) {
    background-color: rgba(0, 0, 0, 0.2);
    backdrop-filter: blur(4px);
  }
}
/* 四角相对视口定位，留出 Header(120px)/Footer(100px) 避免重叠 */
.panel.tl {
  top: 125px;
  left: 30px;
}
.panel.tr {
  top: 125px;
  right: 30px;
}
.panel.bl {
  bottom: 110px;
  left: 30px;
}
.panel.br {
  bottom: 110px;
  right: 30px;
}

.panel-content {
  padding: 13px;
  overflow: auto;
  height: 100%;
  box-sizing: border-box;
}

/* ====== 与 flood-backup 一致的分组样式 ====== */
.tool-section {
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  &:last-child {
    border-bottom: none;
    margin-bottom: 0;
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

/* ====== 与 flood-backup 一致的表单/参数区 ====== */
.compact-form {
  :deep(.ant-form-item) {
    margin-bottom: 10px;
  }
  :deep(.ant-form-item-label > label) {
    color: rgba(255, 255, 255, 0.85);
    font-size: 12px;
  }
  :deep(.ant-input),
  :deep(.ant-input-number),
  :deep(.ant-select-selector) {
    background: rgba(0, 0, 0, 0.15);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #fff;
  }
  :deep(.ant-input[disabled]) {
    color: rgba(255, 255, 255, 0.7);
  }
}

.param-control {
  background: rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  padding: 10px 12px;
}
.param-table {
  background: transparent;
  border: none;
  margin-bottom: 0;
  overflow: visible;
}
.param-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.9);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.param-row:last-child {
  border-bottom: none;
}
.param-row .param-label {
  color: rgba(255, 255, 255, 0.85);
  margin: 0;
  flex-shrink: 0;
  font-size: 12px;
}
.param-row .param-value {
  margin-left: 8px;
  text-align: right;
}
.param-row .param-value.num {
  color: #fff;
  font-weight: 700;
  font-size: 14px;
  text-shadow:
    0 0 8px rgba(0, 200, 255, 0.8),
    0 0 15px rgba(0, 200, 255, 0.4);
}
.param-row :deep(.ant-input-number) {
  width: 88px;
  font-size: 13px;
}
.param-row :deep(.ant-input-number .ant-input-number-input) {
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  text-shadow: 0 0 6px rgba(0, 200, 255, 0.6);
}
.param-row :deep(.ant-input-number) {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(0, 200, 255, 0.4);
}
.param-row :deep(.ant-input-number:hover) {
  border-color: rgba(0, 200, 255, 0.8);
  box-shadow: 0 0 8px rgba(0, 200, 255, 0.3);
}

.computed-note {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.6);
  margin-top: 4px;
  font-style: italic;
}

/* ====== 与 flood-backup 一致的按钮 ====== */
.tool-buttons {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}
.tool-buttons.four-col {
  grid-template-columns: repeat(4, 1fr);
}
.tool-btn {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #fff;
  height: 32px;
  padding: 0 8px;
  &:hover:not(:disabled) {
    background: rgba(24, 144, 255, 0.5);
    border-color: #1890ff;
  }
  &:disabled {
    background: rgba(0, 0, 0, 0.15);
    color: rgba(255, 255, 255, 0.4);
  }
}

/* ====== flood 独有：降雨时序、图例、进度条 ====== */
.rain-preview {
  background: rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  padding: 8px;
  max-height: 150px;
  overflow-y: auto;
  /* 滚动条样式 */
  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.3);
    border-radius: 3px;
    &:hover {
      background: rgba(255, 255, 255, 0.5);
    }
  }
  &::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.1);
    border-radius: 3px;
  }
}
.rain-row {
  display: flex;
  justify-content: space-between;
  padding: 4px 0;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.85);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}
.rain-row:last-child {
  border-bottom: none;
}
.rain-empty {
  text-align: center;
  padding: 8px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.progress-wrap {
  margin-top: 8px;
}
.progress-label {
  font-size: 11px;
  text-align: center;
  margin-top: 4px;
  color: rgba(255, 255, 255, 0.8);
}
.legend-inline {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.85);
}
.legend-inline .legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.legend-inline .legend-icon {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}
.legend-inline .legend-icon.line {
  width: 14px;
  height: 2px;
  border-radius: 0;
  background: #13c2c2;
}
.legend-inline .legend-icon.gold {
  background: #fadb14;
}
.legend-inline .legend-icon.red {
  background: #f5222d;
}
.legend-inline .legend-icon.pipe3d {
  background: #722ed1;
}
.legend-inline .legend-icon.flood {
  background: #1890ff;
  opacity: 0.8;
}

/* ====== 播放控制栏 ====== */
.playback-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.play-btn {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  font-size: 14px;
  padding: 0;
  background: rgba(24, 144, 255, 0.6);
  border: 1px solid rgba(24, 144, 255, 0.8);
  color: #fff;
  &:hover {
    background: rgba(24, 144, 255, 0.8);
  }
}
.slider-wrap {
  flex: 1;
  :deep(.ant-slider-rail) {
    background: rgba(255, 255, 255, 0.15);
  }
  :deep(.ant-slider-track) {
    background: #1890ff;
  }
  :deep(.ant-slider-handle) {
    border-color: #1890ff;
  }
}
.time-label {
  flex-shrink: 0;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.85);
  min-width: 70px;
  text-align: right;
}
.speed-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}
.speed-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  flex-shrink: 0;
}
.speed-btn {
  height: 24px;
  padding: 0 8px;
  font-size: 11px;
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: #fff;
  &:hover {
    border-color: #1890ff;
  }
}
.realtime-stats {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.8);
  padding: 6px 10px;
  background: rgba(0, 0, 0, 0.15);
  border-radius: 4px;
  b {
    color: #1890ff;
    font-weight: 600;
  }
}
</style>
