<template>
  <!-- Cesium 场景：全屏铺底 -->
  <div class="scene-holder" ref="sceneEl"></div>

  <!-- 左上：降雨时序参数调整 -->
  <Panel :panelStyle="panelStyleTopLeft" class="panel tl">
    <template #head>降雨参数 & 管网数据</template>
    <template #content>
      <div style="padding: 13px">
        <!-- 管网数据上传 -->
        <div class="tool-section">
          <div class="section-title">🗺️ 管网数据</div>
          <a-upload
            :before-upload="handleNetworkUpload"
            accept=".json"
            :show-upload-list="false"
          >
            <a-button type="primary" size="small" block style="margin-bottom: 8px">
              📂 上传管网JSON
            </a-button>
          </a-upload>
          <div v-if="networkData" class="network-info">
            <div style="color: #52c41a; margin-bottom: 4px;">
              ✅ 已加载管网数据
            </div>
            <div style="font-size: 12px; color: #888;">
              节点: {{ networkData.nodes.length }} 个 | 
              管道: {{ networkData.conduits.length }} 条
            </div>
            <div class="tool-buttons" style="margin-top: 8px;">
              <a-button size="small" @click="visualizeNetwork" style="flex: 1;">
                🎨 显示管网
              </a-button>
              <a-button size="small" @click="clearNetwork" style="flex: 1;">
                清除
              </a-button>
            </div>
          </div>
          <div v-else class="network-info" style="color: #999; font-size: 12px;">
            当前使用默认单节点模式
          </div>
        </div>
        
        <div class="tool-section">
          <div class="section-title">公式参数 (mm/min)</div>
          <a-form layout="vertical" class="compact-form">
            <a-row :gutter="8">
              <a-col :span="12">
                <a-form-item label="A">
                  <a-input-number v-model:value="rainParams.A" :min="0" :step="0.001" style="width:100%" />
                </a-form-item>
              </a-col>
              <a-col :span="12">
                <a-form-item label="c">
                  <a-input-number v-model:value="rainParams.c" :min="0" :step="0.001" style="width:100%" />
                </a-form-item>
              </a-col>
              <a-col :span="12">
                <a-form-item label="b">
                  <a-input-number v-model:value="rainParams.b" :min="0" :step="0.1" style="width:100%" />
                </a-form-item>
              </a-col>
              <a-col :span="12">
                <a-form-item label="n">
                  <a-input-number v-model:value="rainParams.n" :min="0" :step="0.001" style="width:100%" />
                </a-form-item>
              </a-col>
              <a-col :span="12">
                <a-form-item label="r">
                  <a-input-number v-model:value="rainParams.r" :min="0" :step="0.001" style="width:100%" />
                </a-form-item>
              </a-col>
              <a-col :span="12">
                <a-form-item label="短历时 t_sh (min)">
                  <a-input-number v-model:value="rainParams.t_sh" :min="1" :step="1" style="width:100%" />
                </a-form-item>
              </a-col>
              <a-col :span="12">
                <a-form-item label="长历时 t_lg (min)">
                  <a-input-number v-model:value="rainParams.t_lg" :min="1" :step="1" style="width:100%" />
                </a-form-item>
              </a-col>
            </a-row>
            <div class="tool-buttons">
              <a-button type="primary" size="small" class="tool-btn" @click="generateRainfall">生成时序</a-button>
              <a-button size="small" class="tool-btn" @click="clearRain">清空</a-button>
            </div>
          </a-form>
        </div>

        <!-- 计算强度预览 -->
        <div class="tool-section">
          <div class="section-title">强度计算 (mm/min)</div>
          <div class="rain-preview">
            <div class="rain-row">
              <span>i_sh (短历时)</span>
              <span>{{ computedIsh }}</span>
            </div>
            <div class="rain-row">
              <span>i_lg (长历时)</span>
              <span>{{ computedIlg }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </Panel>

  <!-- 右上：地表参数 -->
  <Panel :panelStyle="panelStyleTopRight" class="panel tr">
    <template #head>地表参数</template>
    <template #content>
      <div style="padding: 13px">
        <div class="tool-section">
          <div class="section-title">子汇/子区/SCS</div>
          <div class="param-control">
            <a-form layout="vertical" class="compact-form">
              <a-row :gutter="8">
                <a-col :span="12">
                  <a-form-item label="汇水面积(ha)">
                    <a-input-number v-model:value="subcatchment.areaHa" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="不透水率(%)">
                    <a-input-number v-model:value="subcatchment.percentImperv" :min="0" :max="100" :step="1" style="width:100%" />
                    <div class="computed-note">基于土地利用数据计算</div>
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="等效宽度(m)">
                    <a-input-number v-model:value="subcatchment.width" :min="0" :step="0.1" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="坡度(%)">
                    <a-input-number v-model:value="subcatchment.slope" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="不透水糙率 n">
                    <a-input-number v-model:value="subarea.nImperv" :min="0" :step="0.001" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="透水糙率 n">
                    <a-input-number v-model:value="subarea.nPerv" :min="0" :step="0.001" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="SCS曲线数 CN">
                    <a-input-number v-model:value="scs.curveNum" :min="0" :max="100" :step="1" style="width:100%" />
                    <div class="computed-note">基于HSG和土地利用计算</div>
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="干旱天数">
                    <a-input-number v-model:value="scs.dryDays" :min="0" :step="1" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="最大蓄水深度-不透水(mm)">
                    <a-input-number v-model:value="subarea.dstoreImp" :min="0" :step="0.1" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="最大蓄水深度-透水(mm)">
                    <a-input-number v-model:value="subarea.dstorePerv" :min="0" :step="0.1" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="零坡不透水率(%)">
                    <a-input-number v-model:value="subarea.percentZeroImp" :min="0" :max="100" :step="1" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="路由到">
                    <a-select v-model:value="subarea.routeTo" style="width:100%">
                      <a-select-option value="OUTLET">OUTLET</a-select-option>
                      <a-select-option value="IMPERVIOUS">IMPERVIOUS</a-select-option>
                      <a-select-option value="PERVIOUS">PERVIOUS</a-select-option>
                    </a-select>
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="路由百分比(%)">
                    <a-input-number v-model:value="subarea.percentRouted" :min="0" :max="100" :step="1" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="24">
                  <a-form-item label="实时产流(m³/s)">
                    <a-input :value="computedRunoff" disabled />
                    <div class="computed-note">基于SCS-CN和降雨强度计算</div>
                  </a-form-item>
                </a-col>
              </a-row>
            </a-form>
          </div>
        </div>
      </div>
    </template>
  </Panel>

  <!-- 中右：管网参数 -->
  <Panel :panelStyle="panelStyleBottomLeft" class="panel br">
    <template #head>管网参数</template>
    <template #content>
      <div style="padding: 13px">
        <div class="tool-section">
          <div class="section-title">节点/管段/断面</div>
          <div class="param-control">
            <a-form layout="vertical" class="compact-form">
              <a-row :gutter="8">
                <!-- 检查井 (Junction) -->
                <a-col :span="12">
                  <a-form-item label="检查井高程(m)">
                    <a-input-number v-model:value="junction.invertElev" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="最大水深(m)">
                    <a-input-number v-model:value="junction.maxDepth" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="初始水深(m)">
                    <a-input-number v-model:value="junction.initDepth" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="溢流水深(m)">
                    <a-input-number v-model:value="junction.surDepth" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="汇水面积(溢流, m²)">
                    <a-input-number v-model:value="junction.aPonded" :min="0" :step="0.1" style="width:100%" />
                  </a-form-item>
                </a-col>
                <!-- 出水口 (Outfall) -->
                <a-col :span="12">
                  <a-form-item label="出水口高程(m)">
                    <a-input-number v-model:value="outfall.invertElev" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="出水口类型">
                    <a-select v-model:value="outfall.type" style="width:100%">
                      <a-select-option value="FREE">FREE</a-select-option>
                      <a-select-option value="NORMAL">NORMAL</a-select-option>
                      <a-select-option value="FIXED">FIXED</a-select-option>
                    </a-select>
                  </a-form-item>
                </a-col>
                <!-- 管段 (Conduit) -->
                <a-col :span="12">
                  <a-form-item label="管长(m)">
                    <a-input-number v-model:value="conduit.length" :min="0" :step="0.1" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="管坡(%)">
                    <a-input-number v-model:value="conduit.slope" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="糙率 n">
                    <a-input-number v-model:value="conduit.roughness" :min="0" :step="0.001" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="入口偏移(m)">
                    <a-input-number v-model:value="conduit.inOffset" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="出口偏移(m)">
                    <a-input-number v-model:value="conduit.outOffset" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="初始流量(m³/s)">
                    <a-input-number v-model:value="conduit.initFlow" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="最大流量(m³/s)">
                    <a-input-number v-model:value="conduit.maxFlow" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <!-- 断面 (XSection) -->
                <a-col :span="12">
                  <a-form-item label="管径(m)">
                    <a-input-number v-model:value="xsection.geom1" :min="0" :step="0.01" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="断面形状">
                    <a-select v-model:value="xsection.shape" style="width:100%">
                      <a-select-option value="CIRCULAR">CIRCULAR</a-select-option>
                      <a-select-option value="RECT_OPEN">RECT_OPEN</a-select-option>
                    </a-select>
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="孔数">
                    <a-input-number v-model:value="xsection.barrels" :min="1" :step="1" style="width:100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="24">
                  <a-form-item label="实时管流(m³/s)">
                    <a-input :value="computedPipeFlow" disabled />
                    <div class="computed-note">基于曼宁公式和坡度计算</div>
                  </a-form-item>
                </a-col>
              </a-row>
            </a-form>
          </div>
        </div>
      </div>
    </template>
  </Panel>

  <!-- 右下：展示与运行 -->
  <Panel :panelStyle="panelStyleBottomRight" class="panel bl">
    <template #head>结果展示与运行</template>
    <template #content>
      <div style="padding: 13px">
        <!-- 降雨时序预览 -->
        <div class="tool-section">
          <div class="section-title">降雨时序(预览, mm/h)</div>
          <div class="rain-preview">
            <div v-for="(r, i) in rainRows.slice(0, 5)" :key="i" class="rain-row"> <!-- 只显示前5条，避免拥挤 -->
              <span>{{ r.date }} {{ r.time }}</span>
              <span>{{ (r.intensity * 60).toFixed(1) }}</span> <!-- 转 mm/h -->
            </div>
            <div v-if="!rainRows.length" class="rain-empty">暂无数据，点击生成</div>
            <div v-if="rainRows.length > 5" class="rain-empty">... 共 {{ rainRows.length }} 条</div>
          </div>
        </div>

        <!-- 坐标 -->
        <div class="tool-section">
          <div class="section-title">坐标</div>
          <a-form layout="vertical" class="compact-form">
            <a-row :gutter="8">
              <a-col :span="12">
                <a-form-item label="节点经度">
                  <a-input-number v-model:value="coordinate.lon" :min="-180" :max="180" :step="0.000001" style="width:100%" />
                </a-form-item>
              </a-col>
              <a-col :span="12">
                <a-form-item label="节点纬度">
                  <a-input-number v-model:value="coordinate.lat" :min="-90" :max="90" :step="0.000001" style="width:100%" />
                </a-form-item>
              </a-col>
            </a-row>
          </a-form>
        </div>

        <!-- JSON 预览 (折叠) -->
        <div v-if="showJson" class="tool-section">
          <div class="section-title">请求JSON(预览)</div>
          <div class="json-box">{{ payloadPretty }}</div>
        </div>

        <!-- 运行控制 -->
        <div class="tool-section">
          <div class="section-title">SWMM 运行</div>
          <!-- 一键演示按钮 -->
          <div class="tool-buttons" style="margin-bottom: 8px;">
            <a-button type="primary" danger size="small" class="tool-btn" :loading="loading" @click="quickDemo" style="grid-column: 1 / -1;">
              ⚡ 一键演示完整流程
            </a-button>
          </div>
          <div class="tool-buttons">
            <a-button type="primary" size="small" class="tool-btn" :loading="loading" @click="runSwmm">运行模型</a-button>
            <a-button size="small" class="tool-btn" @click="toggleShowJson">JSON {{ showJson ? '隐藏' : '预览' }}</a-button>
          </div>
          <a-form layout="vertical" class="compact-form" v-if="runId">
            <a-form-item label="运行ID">
              <a-input :value="runId" disabled />
            </a-form-item>
          </a-form>
          <div class="tool-buttons" v-if="runId">
            <a-button size="small" class="tool-btn" @click="downloadInp">下载INP</a-button>
            <a-button size="small" class="tool-btn" @click="previewRpt">预览RPT</a-button>
          </div>
          <div class="tool-buttons" v-if="runId" style="margin-top: 8px;">
            <a-button type="primary" size="small" class="tool-btn" @click="visualizeFlood" style="grid-column: 1 / -1;">
              <span>🌊 可视化淹没效果</span>
            </a-button>
          </div>
          <div class="tool-buttons" v-if="floodPrimitives.length > 0" style="margin-top: 8px;">
            <a-button size="small" class="tool-btn" @click="clearFloodVisualization" style="grid-column: 1 / -1;">
              清除淹没效果
            </a-button>
          </div>
        </div>
      </div>
    </template>
  </Panel>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { message } from 'ant-design-vue'
import axios from 'axios'
import * as Cesium from 'cesium'
import Panel from '@/components/Panel.vue'
import { initViewer, setScene } from '@/cesiumTools/sceneManager.js'

/* Cesium场景相关 */
const sceneEl = ref(null)
let viewer = null
let floodEntity = null
let floodPrimitives = []

/* 面板样式：四个面板布局，边框加粗 */
const panelStyleTopLeft = { width: '380px', height: '530px', backgroundColor: 'rgba(0,0,0,.2)', color: '#fff', position: 'absolute', pointerEvents: 'all' }
const panelStyleTopRight = { width: '380px', height: '700px', backgroundColor: 'rgba(0,0,0,.2)', color: '#fff', position: 'absolute', pointerEvents: 'all', top: '140px', right: '30px' }
const panelStyleBottomLeft = { width: '380px', height: '800px', backgroundColor: 'rgba(0,0,0,.2)', color: '#fff', position: 'absolute', pointerEvents: 'all', top: '140px', left: '1000px' }
const panelStyleBottomRight = { width: '380px', height: '280px', backgroundColor: 'rgba(0,0,0,.2)', color: '#fff', position: 'absolute', pointerEvents: 'all', bottom: '120px', right: '1000px' }

// /* 降雨参数 (基于公式) */
const rainParams = reactive({
  A: 16.261,
  c: 0.679,
  b: 17.1,
  n: 0.701,
  r: 0.420,
  t_sh: 120, // min
  t_lg: 180  // min
})

/* 地表相关 */
const subcatchment = reactive({
  name: 'S1',
  raingage: 'RG1',
  outlet: 'J1',
  areaHa: 12.35,
  percentImperv: 65.0,
  width: 180.0,
  slope: 1.2,
  curbLen: 0.0
})

const subarea = reactive({
  name: 'S1',
  nImperv: 0.013,
  nPerv: 0.240,
  dstoreImp: 1.50,
  dstorePerv: 7.00,
  percentZeroImp: 25.0,
  routeTo: 'OUTLET',
  percentRouted: 100.0
})

const scs = reactive({
  name: 'S1',
  curveNum: 88,
  dryDays: 5
})

/* 管网相关 */
const junction = reactive({
  name: 'J1',
  invertElev: 27.350,
  maxDepth: 3.000,
  initDepth: 0.000,
  surDepth: 0.500,
  aPonded: 50.0
})

const outfall = reactive({
  name: 'O1',
  invertElev: 24.000,
  type: 'FREE'
})

const conduit = reactive({
  name: 'C1',
  fromNode: 'J1',
  toNode: 'O1',
  length: 220.0,
  slope: 0.8,
  roughness: 0.013,
  inOffset: 0.0,
  outOffset: 0.0,
  initFlow: 0.0,
  maxFlow: 0.0
})

const xsection = reactive({
  name: 'C1',
  shape: 'CIRCULAR',
  geom1: 0.80,
  geom2: 0,
  geom3: 0,
  geom4: 0,
  barrels: 1,
  culvert: null
})

const coordinate = reactive({
  node: 'J1',
  lon: 117.144300,
  lat: 34.214500
})

/* 降雨时序 */
const rainRows = ref([])

function clearRain() { rainRows.value = [] }

// 生成降雨时序：基于公式计算峰值，简单 Chicago 雨型 (0-峰-0)
function generateRainfall() {
  const { A, c, b, n, r, t_lg } = rainParams
  const duration = t_lg // 总历时
  const step = 5 // 5 min
  const steps = Math.floor(duration / step)

  // 1. 确定峰值时刻 (绝对时间 min)
  const t_peak = duration * r

  const startDate = new Date() // 建议提取出来变成组件的一个 ref，保证运行模型时时间一致

  rainRows.value = Array.from({ length: steps + 1 }, (_, idx) => {
    const t_current = idx * step // 当前时刻
    let intensity = 0 // mm/min

    // 芝加哥雨型瞬时强度公式
    // i = [A * ( (1-n)*t/r + b )] / [ (t/r + b)^(n+1) ]  <-- 这是简化版思路，通常分为峰前峰后

    let t_rel = 0 // 相对峰值的时间距离
    if (t_current < t_peak) {
      // 峰前: t_before
      t_rel = t_peak - t_current
      // 避免除以0或负数，加一个小量
      if(t_rel === 0) t_rel = 0.001
      // 峰前公式 (Divisor uses r)
      const num = A * ((1 - n) * t_rel / r + b)
      const den = Math.pow(t_rel / r + b, n + 1)
      intensity = num / den
    } else {
      // 峰后: t_after
      t_rel = t_current - t_peak
      if(t_rel === 0) t_rel = 0.001
      // 峰后公式 (Divisor uses 1-r)
      const num = A * ((1 - n) * t_rel / (1 - r) + b)
      const den = Math.pow(t_rel / (1 - r) + b, n + 1)
      intensity = num / den
    }

    const timeDate = new Date(startDate.getTime() + t_current * 60000)
    return {
      date: timeDate.toISOString().split('T')[0],
      time: timeDate.toTimeString().split(' ')[0],
      intensity: intensity // mm/min
    }
  })
  
  // 增强的视觉反馈
  message.success(`✅ 生成完成！共 ${rainRows.value.length} 个时间点`, 3)
  console.log('📊 降雨时序已生成:', rainRows.value)
  
  // 滚动到降雨预览区域，让用户看到生成的数据
  setTimeout(() => {
    message.info('👇 查看右下角面板的降雨时序预览', 3)
  }, 1000)
}


/* 计算强度 */
const computedIsh = computed(() => {
  const { A, c, b, n, r, t_sh } = rainParams
  return (A * (1 + c * Math.log10((1 - n) * t_sh + b)) / (((t_sh + b) ** (n - 1)) / (r + b))).toFixed(3)
})
const computedIlg = computed(() => {
  const { A, c, b, n, r, t_lg } = rainParams
  return (A * (1 + c * Math.log10((1 - n) * t_lg + b)) / (((t_lg + b) ** (n - 1)) / (1 - r + b))).toFixed(3)
})

/* 其他计算 */
const computedRunoff = computed(() => {
  const cn = Number(scs.curveNum || 0)
  const i = Number(rainRows.value[0]?.intensity || 0) // mm/min -> mm/h *60? 但简化
  const s = 1000 * (25.4 * 1000 / cn - 254) / 25.4 // mm
  const q = Math.max(0, (Math.pow(i * 60, 2) - i * 60 * s) / Math.pow(i * 60 + s, 2)) // mm/h
  const area = Number(subcatchment.areaHa || 0) * 10000 / 3600000 // ha to m²/s
  return (q / 3600 * area * 1000).toFixed(3) // m³/s 简化
})

const computedPipeFlow = computed(() => {
  const n = Number(conduit.roughness || 0.001) // 防止除0
  const d = Number(xsection.geom1 || 0)
  if (n <= 0 || d <= 0) return '0.000'

  // 圆管满流假设
  const area = Math.PI * d * d / 4
  const wetPerimeter = Math.PI * d
  const r_h = area / wetPerimeter // 满流时 R = D/4
  const s = Number(conduit.slope || 0) / 100 // 百分比转小数

  // 修正后的计算
  const v = (1 / n) * Math.pow(r_h, 2 / 3) * Math.sqrt(s)
  return (v * area).toFixed(3)
})


/* SWMM 运行 */
const loading = ref(false)
const runId = ref('')
const showJson = ref(false)

function pad2(n){ return String(n).padStart(2, '0') }
function toDate(d){ const dt = new Date(d); return `${dt.getFullYear()}-${pad2(dt.getMonth()+1)}-${pad2(dt.getDate())}` }
function toTime(d){ const dt = new Date(d); return `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}:${pad2(dt.getSeconds())}` }

const payload = computed(() => {
  const base = {
    modelTitle: networkData.value ? '矿大南湖校区真实管网模拟' : '矿大内涝模拟',
    startDate: toDate(new Date()),
    startTime: toTime(new Date()),
    endDate: toDate(new Date(Date.now() + rainParams.t_lg * 60000)),
    endTime: toTime(new Date(Date.now() + rainParams.t_lg * 60000)),
    reportStep: '00:05:00',
    rainfall: rainRows.value.map(row => ({ ...row, intensity: row.intensity * 60 })) // to mm/h
  }
  
  // 如果有管网数据，使用管网；否则使用默认单节点
  if (networkData.value && networkData.value.nodes && networkData.value.nodes.length > 0) {
    base.network = networkData.value
  } else {
    base.s = { ...subcatchment }
    base.sa = { ...subarea }
    base.scs = { ...scs }
    base.j1 = { ...junction }
    base.o1 = { ...outfall }
    base.c1 = { ...conduit }
    base.x1 = { ...xsection }
    base.coordJ1 = { ...coordinate }
  }
  
  return base
})
const payloadPretty = computed(() => JSON.stringify(payload.value, null, 2))

async function runSwmm() {
  if (!rainRows.value.length) return message.warning('请先生成降雨时序')
  loading.value = true
  runId.value = ''
  try {
    const { data } = await axios.post('/api/swmm/run', payload.value)
    
    if (data.success) {
      runId.value = data.runId || ''
      message.success(`SWMM模拟完成！RunId: ${runId.value}`)
      message.info('点击"可视化淹没效果"按钮查看结果', 3)
    } else {
      message.error(data.message || '运行失败')
    }
  } catch (e) {
    console.error(e)
    const errorMsg = e?.response?.data?.message || e.message || '运行失败'
    message.error('SWMM运行失败: ' + errorMsg)
  } finally {
    loading.value = false
  }
}

function toggleShowJson() { showJson.value = !showJson.value }

function downloadInp(){
  if(!runId.value) return
  window.open(`/api/swmm/${runId.value}/inp`, '_blank')
}
function previewRpt(){
  if(!runId.value) return
  window.open(`/api/swmm/${runId.value}/rpt`, '_blank')
}

/* ========== 管网数据管理 ========== */
const networkData = ref(null)
let networkEntities = [] // 存储管网可视化实体

// 上传管网数据
function handleNetworkUpload(file) {
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result)
      
      // 验证数据格式
      if (!data.nodes || !Array.isArray(data.nodes) || data.nodes.length === 0) {
        message.error('数据格式错误：缺少nodes数组')
        return false
      }
      if (!data.conduits || !Array.isArray(data.conduits)) {
        message.error('数据格式错误：缺少conduits数组')
        return false
      }
      
      networkData.value = data
      message.success(`✅ 管网数据加载成功！${data.nodes.length}个节点, ${data.conduits.length}条管道`)
      console.log('管网数据:', data)
      
      // 自动可视化
      setTimeout(() => visualizeNetwork(), 500)
    } catch (error) {
      console.error('解析失败:', error)
      message.error('数据格式错误：' + error.message)
    }
  }
  reader.readAsText(file)
  return false // 阻止自动上传
}

// 可视化管网
function visualizeNetwork() {
  if (!networkData.value || !viewer) {
    message.error('请先加载管网数据')
    return
  }
  
  clearNetwork()
  
  const { nodes, conduits } = networkData.value
  
  // 1. 绘制节点
  nodes.forEach(node => {
    const position = Cesium.Cartesian3.fromDegrees(node.x, node.y, node.elevation || 0)
    
    const entity = viewer.entities.add({
      position: position,
      point: {
        pixelSize: node.type === 'JUNCTION' ? 8 : 12,
        color: node.type === 'JUNCTION' ? 
          Cesium.Color.YELLOW.withAlpha(0.9) : 
          Cesium.Color.RED.withAlpha(0.9),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND
      },
      label: {
        text: node.name,
        font: '11px sans-serif',
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -12),
        heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND
      }
    })
    
    networkEntities.push(entity)
  })
  
  // 2. 绘制管道
  conduits.forEach(conduit => {
    const fromNode = nodes.find(n => n.name === conduit.fromNode)
    const toNode = nodes.find(n => n.name === conduit.toNode)
    
    if (fromNode && toNode) {
      const entity = viewer.entities.add({
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArrayHeights([
            fromNode.x, fromNode.y, fromNode.elevation || 0,
            toNode.x, toNode.y, toNode.elevation || 0
          ]),
          width: 3,
          material: new Cesium.PolylineGlowMaterialProperty({
            glowPower: 0.2,
            taperPower: 0.5,
            color: Cesium.Color.CYAN.withAlpha(0.8)
          }),
          clampToGround: false
        }
      })
      
      networkEntities.push(entity)
    }
  })
  
  // 3. 飞向管网中心
  if (nodes.length > 0) {
    const centerNode = nodes[Math.floor(nodes.length / 2)]
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(centerNode.x, centerNode.y, 1500),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-45),
        roll: 0.0
      },
      duration: 2
    })
  }
  
  message.success('✅ 管网已可视化！')
}

// 清除管网可视化
function clearNetwork() {
  networkEntities.forEach(entity => {
    viewer.entities.remove(entity)
  })
  networkEntities = []
}

/* ========== Cesium场景初始化 ========== */
onMounted(() => {
  try {
    // 初始化Cesium场景
    viewer = initViewer(sceneEl.value)
    setScene(viewer)
    
    // 启用相机控制 - 允许用户自由旋转缩放
    viewer.scene.screenSpaceCameraController.enableRotate = true
    viewer.scene.screenSpaceCameraController.enableZoom = true
    viewer.scene.screenSpaceCameraController.enableTilt = true
    viewer.scene.screenSpaceCameraController.enableLook = true
    
    // 飞到矿大南湖校区
    setTimeout(() => {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(117.144300, 34.214500, 2000),
        orientation: {
          heading: Cesium.Math.toRadians(0),
          pitch: Cesium.Math.toRadians(-45),
          roll: 0.0
        },
        duration: 2,
        complete: () => {
          console.log('✅ 已飞行到矿大南湖校区')
          message.success('场景已准备就绪！可以开始操作', 2)
        }
      })
    }, 500)
    
    // 尝试加载3D模型（如果转换完成了）
    loadCampusModel()
  } catch (error) {
    console.error('Cesium初始化失败:', error)
    message.error('三维场景初始化失败，请刷新页面重试')
  }
})

onUnmounted(() => {
  if (viewer) {
    viewer.destroy()
    viewer = null
  }
})

/* 加载校区3D模型 */
function loadCampusModel() {
  // 尝试加载矿大模型
  const modelUrl = 'http://localhost:8888/model/kd/tileset.json'
  
  const tileset = viewer.scene.primitives.add(
    new Cesium.Cesium3DTileset({
      url: modelUrl,
      maximumScreenSpaceError: 16,
      maximumMemoryUsage: 512
    })
  )
  
  tileset.readyPromise
    .then(() => {
      console.log('✅ 矿大3D模型加载成功')
      message.success('3D模型加载成功！', 2)
      // 飞到模型位置
      viewer.zoomTo(tileset, new Cesium.HeadingPitchRange(0, -0.5, tileset.boundingSphere.radius * 2))
    })
    .catch(err => {
      console.warn('⚠️ 模型加载失败，请确保静态服务器运行在 8888 端口')
      // 不弹窗，只在控制台提示
    })
}

/* ========== 淹没可视化逻辑 ========== */
// 解析SWMM输出并显示淹没效果
async function visualizeFlood() {
  if (!runId.value) {
    message.warning('请先运行SWMM模型')
    return
  }
  
  try {
    message.loading('正在解析模拟结果...', 0)
    
    // 下载RPT文件并解析
    const { data: rptContent } = await axios.get(`/api/swmm/${runId.value}/rpt`, { 
      responseType: 'text' 
    })
    
    // 解析RPT文件，提取节点淹没信息
    const floodData = parseSwmmReport(rptContent)
    
    if (floodData.length === 0) {
      message.destroy()
      message.info('未检测到淹没情况')
      return
    }
    
    // 在Cesium中显示淹没效果
    displayFloodOnMap(floodData)
    
    message.destroy()
    message.success(`检测到 ${floodData.length} 个淹没节点`)
  } catch (error) {
    message.destroy()
    console.error('可视化失败:', error)
    message.error('淹没可视化失败: ' + (error.message || '未知错误'))
  }
}

// 解析SWMM报告文件
function parseSwmmReport(rptText) {
  const floodData = []
  
  // 查找 "Node Flooding Summary" 部分
  const floodSectionMatch = rptText.match(/Node Flooding Summary[\s\S]*?(?=\n\n|\*\*\*|$)/)
  
  if (!floodSectionMatch) {
    console.log('报告中未找到淹没数据')
    return floodData
  }
  
  const lines = floodSectionMatch[0].split('\n')
  
  // 跳过标题行，解析数据行
  for (let i = 3; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line || line.startsWith('-') || line.startsWith('*')) continue
    
    // 解析格式: NodeName  Hours  MaxRate  TimeMax  TotalVolume  MaxPondedDepth
    const parts = line.split(/\s+/)
    if (parts.length >= 6) {
      const nodeName = parts[0]
      const maxDepth = parseFloat(parts[5]) // 最大积水深度 (m)
      
      if (maxDepth > 0) {
        // 从管网数据或默认坐标获取节点位置
        let lon = coordinate.lon
        let lat = coordinate.lat
        let elevation = junction.invertElev
        
        if (networkData.value && networkData.value.nodes) {
          const node = networkData.value.nodes.find(n => n.name === nodeName)
          if (node) {
            lon = node.x
            lat = node.y
            elevation = node.elevation || 50.0
          }
        }
        
        floodData.push({
          node: nodeName,
          lon: lon,
          lat: lat,
          elevation: elevation,
          maxDepth: maxDepth
        })
      }
    }
  }
  
  return floodData
}

// 在地图上显示淹没效果
function displayFloodOnMap(floodData) {
  // 清除之前的淹没效果
  clearFloodVisualization()
  
  floodData.forEach(flood => {
    const { lon, lat, maxDepth, node, elevation } = flood
    
    // 计算淹没区域的高程
    const position = Cesium.Cartesian3.fromDegrees(lon, lat)
    
    // 添加淹没区域（圆形水面）
    const radius = 50 // 淹没半径 (米)
    const waterHeight = (elevation || junction.invertElev) + maxDepth // 水面高程
    
    // 创建淹没水面实体
    const floodCircle = viewer.entities.add({
      name: `淹没区域-${node}`,
      position: Cesium.Cartesian3.fromDegrees(lon, lat, waterHeight),
      ellipse: {
        semiMinorAxis: radius,
        semiMajorAxis: radius,
        height: waterHeight,
        material: Cesium.Color.CYAN.withAlpha(0.5),
        outline: true,
        outlineColor: Cesium.Color.BLUE,
        outlineWidth: 2
      },
      label: {
        text: `${node}\n深度: ${maxDepth.toFixed(2)}m`,
        font: '14px sans-serif',
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -20)
      }
    })
    
    floodPrimitives.push(floodCircle)
    
    // 添加水面上升动画
    animateFloodRise(floodCircle, (elevation || junction.invertElev), waterHeight)
  })
  
  // 飞到淹没区域
  if (floodData.length > 0) {
    const firstFlood = floodData[0]
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(
        firstFlood.lon, 
        firstFlood.lat, 
        500
      ),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-60),
        roll: 0.0
      },
      duration: 2
    })
  }
}

// 水面上升动画
function animateFloodRise(entity, startHeight, endHeight) {
  const duration = 3000 // 3秒
  const startTime = Date.now()
  
  const animate = () => {
    const elapsed = Date.now() - startTime
    const progress = Math.min(elapsed / duration, 1)
    
    // 使用缓动函数
    const easeProgress = 1 - Math.cos(progress * Math.PI / 2)
    const currentHeight = startHeight + (endHeight - startHeight) * easeProgress
    
    // 更新水面高度
    if (entity.ellipse) {
      entity.ellipse.height = currentHeight
      entity.position = Cesium.Cartesian3.fromDegrees(
        coordinate.lon,
        coordinate.lat,
        currentHeight
      )
    }
    
    if (progress < 1) {
      requestAnimationFrame(animate)
    }
  }
  
  animate()
}

// 清除淹没可视化
function clearFloodVisualization() {
  floodPrimitives.forEach(primitive => {
    viewer.entities.remove(primitive)
  })
  floodPrimitives = []
  message.success('已清除淹没效果')
}

/* ========== 一键演示功能 ========== */
async function quickDemo() {
  try {
    // 第1步：生成降雨
    message.loading('【1/3】生成降雨时序...', 0)
    generateRainfall()
    await new Promise(resolve => setTimeout(resolve, 1000))
    message.destroy()
    
    // 第2步：运行SWMM
    message.loading('【2/3】运行SWMM模拟...可能需要30秒', 0)
    loading.value = true
    
    try {
      const { data } = await axios.post('/api/swmm/run', payload.value)
      
      if (data.success) {
        runId.value = data.runId || ''
        message.destroy()
        message.success(`【2/3】SWMM模拟完成！`, 2)
        
        // 第3步：可视化
        await new Promise(resolve => setTimeout(resolve, 1000))
        message.loading('【3/3】生成三维淹没效果...', 0)
        
        // 解析并可视化
        const { data: rptContent } = await axios.get(`/api/swmm/${runId.value}/rpt`, { 
          responseType: 'text' 
        })
        
        const floodData = parseSwmmReport(rptContent)
        
        if (floodData.length === 0) {
          message.destroy()
          message.warning('未检测到淹没！降雨强度可能不够，请尝试增大参数A', 5)
        } else {
          displayFloodOnMap(floodData)
          message.destroy()
          message.success(`🎉 演示完成！检测到 ${floodData.length} 个淹没节点`, 5)
        }
      } else {
        message.destroy()
        message.error('后端服务错误: ' + (data.message || '未知错误'))
      }
    } catch (e) {
      message.destroy()
      console.error(e)
      const errorMsg = e?.response?.data?.message || e.message || '运行失败'
      message.error('❌ SWMM运行失败: ' + errorMsg + '\n\n请确保后端服务已启动！', 8)
    }
  } catch (error) {
    console.error('演示失败:', error)
    message.error('演示失败: ' + error.message)
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
/* ====== 通用布局 ====== */
.scene-holder { position: absolute; inset: 0; }
.panel {
  position: absolute;
  //border: 2px solid rgba(255, 255, 255, 0.3); /* 边框加粗 */
  border-radius: 8px;
}
.panel.tl { top: 140px; left: 30px; }
.panel.tr { top: 140px; right: 30px; }
.panel.bl { bottom: 120px; left: 30px; }
.panel.br { bottom: 120px; right: 300px; }

/* ====== 统一的分组样式 ====== */
.tool-section {
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  &:last-child { border-bottom: none; margin-bottom: 0; }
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

/* ====== 表单紧凑化 ====== */
.compact-form {
  :deep(.ant-form-item) { margin-bottom: 10px; }
  :deep(.ant-form-item-label > label) {
    color: rgba(255, 255, 255, 0.85);
    font-size: 12px;
  }
  :deep(.ant-input), :deep(.ant-input-number), :deep(.ant-select-selector) {
    background: rgba(0, 0, 0, 0.15);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #fff;
  }
  :deep(.ant-input[disabled]) { color: rgba(255, 255, 255, 0.7); }
}

/* ====== 按钮行 ====== */
.tool-buttons {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.tool-btn {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #fff;
  height: 32px;
  padding: 0 8px;
  &:hover {
    background: rgba(24, 144, 255, 0.5);
    border-color: #1890ff;
  }
}

/* ====== 降雨预览 ====== */
.rain-preview {
  max-height: 120px;
  overflow: auto;
  background: rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  padding: 8px;
  .rain-row {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.85);
    padding: 4px 0;
    &:not(:last-child) { border-bottom: 1px dashed rgba(255, 255, 255, 0.08); }
  }
  .rain-empty {
    text-align: center;
    color: rgba(255, 255, 255, 0.6);
    font-size: 12px;
    padding: 10px 0;
  }
}

/* ====== JSON 预览 ====== */
.json-box {
  height: 100px;
  overflow: auto;
  padding: 8px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
}

/* ====== 计算说明 ====== */
.computed-note {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.6);
  margin-top: 2px;
  font-style: italic;
}
</style>