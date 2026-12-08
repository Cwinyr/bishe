<template>
  <!-- Cesium 三维场景 -->
  <div class="scene-container" ref="sceneEl"></div>

  <!-- 控制面板 -->
  <div class="control-panel">
    <div class="panel-header">
      <h3>淹没分析系统</h3>
      <div class="network-info">
        <span>管网节点: {{ networkStats.junctions }}个</span>
        <span>管道: {{ networkStats.totalConduits }}条</span>
      </div>
    </div>

    <!-- 降雨情景 -->
    <div class="panel-section">
      <div class="section-title">
        <span>降雨情景</span>
        <a-switch v-model:checked="showAdvanced" size="small" />
        <span style="font-size: 12px; color: #999;">高级参数</span>
      </div>
      
      <div class="scenario-buttons">
        <a-button 
          v-for="scenario in rainfallScenarios" 
          :key="scenario.name"
          :type="selectedScenario === scenario.name ? 'primary' : 'default'"
          size="large"
          block
          @click="selectScenario(scenario)"
          style="margin-bottom: 8px;"
        >
          <span style="font-weight: bold;">{{ scenario.label }}</span>
          <div style="font-size: 11px; opacity: 0.8;">{{ scenario.desc }}</div>
        </a-button>
      </div>

      <!-- 高级参数（可折叠） -->
      <div v-if="showAdvanced" class="advanced-params">
        <a-divider style="margin: 12px 0;">参数调整</a-divider>
        <a-row :gutter="[8, 8]">
          <a-col :span="12">
            <div class="param-item">
              <label>降雨强度</label>
              <a-input-number v-model:value="rainParams.A" :min="10" :max="50" :step="1" size="small" style="width:100%" />
            </div>
          </a-col>
          <a-col :span="12">
            <div class="param-item">
              <label>降雨历时(min)</label>
              <a-input-number v-model:value="rainParams.duration" :min="60" :max="360" :step="30" size="small" style="width:100%" />
            </div>
          </a-col>
        </a-row>
      </div>
    </div>

    <!-- 模拟控制 -->
    <div class="panel-section">
      <div class="section-title">模拟控制</div>
      
      <a-space direction="vertical" style="width: 100%;" :size="8">
        <!-- 主要操作按钮 -->
        <a-button 
          type="primary" 
          size="large" 
          block 
          :loading="isRunning"
          @click="runAnalysis"
          style="height: 50px; font-size: 16px; font-weight: bold;"
        >
          <template #icon><ThunderboltOutlined /></template>
          {{ isRunning ? '模拟运行中...' : '开始淹没分析' }}
        </a-button>

        <!-- 辅助按钮 -->
        <a-row :gutter="8">
          <a-col :span="12">
            <a-button block @click="toggleNetwork" size="small">
              {{ showNetwork ? '隐藏管网' : '显示管网' }}
            </a-button>
          </a-col>
          <a-col :span="12">
            <a-button block @click="clearFlood" :disabled="!hasFlood" size="small">
              清除淹没
            </a-button>
          </a-col>
        </a-row>

        <a-button block @click="resetView" size="small" style="margin-top: 4px;">
          <template #icon><AimOutlined /></template>
          重置视角
        </a-button>
      </a-space>
    </div>

    <!-- 结果展示 -->
    <div v-if="analysisResult" class="panel-section result-section">
      <div class="section-title">分析结果</div>
      
      <div class="result-stats">
        <div class="stat-item">
          <div class="stat-label">淹没节点</div>
          <div class="stat-value">{{ analysisResult.floodedNodes }}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">最大深度</div>
          <div class="stat-value">{{ analysisResult.maxDepth }}m</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">总淹没量</div>
          <div class="stat-value">{{ analysisResult.totalVolume }}m³</div>
        </div>
      </div>

      <a-progress 
        :percent="analysisResult.drainageEfficiency" 
        :stroke-color="getEfficiencyColor(analysisResult.drainageEfficiency)"
        :format="percent => `排水效率: ${percent}%`"
        style="margin-top: 12px;"
      />
    </div>

    <!-- 图例 -->
    <div class="panel-section legend-section">
      <div class="section-title">图例</div>
      <div class="legend-items">
        <div class="legend-item">
          <span class="legend-dot" style="background: #fadb14;"></span>
          <span>检查井</span>
        </div>
        <div class="legend-item">
          <span class="legend-dot" style="background: #f5222d;"></span>
          <span>出水口</span>
        </div>
        <div class="legend-item">
          <span class="legend-line" style="background: #13c2c2;"></span>
          <span>管道</span>
        </div>
        <div class="legend-item">
          <span class="legend-dot" style="background: #1890ff; opacity: 0.5;"></span>
          <span>淹没区域</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { message } from 'ant-design-vue'
import { ThunderboltOutlined, AimOutlined } from '@ant-design/icons-vue'
import axios from 'axios'
import * as Cesium from 'cesium'
import { initViewer, setScene } from '@/cesiumTools/sceneManager'
import { CUMT_NETWORK, getNetworkStats, getNetworkCenter } from '@/data/networkData'

/* ========== 场景管理 ========== */
const sceneEl = ref(null)
let viewer = null
let networkEntities = []
let floodEntities = []

const networkStats = getNetworkStats()
const showNetwork = ref(true)
const hasFlood = ref(false)

/* ========== 降雨情景 ========== */
const rainfallScenarios = [
  { name: 'light', label: '小雨情景', desc: '20mm/h, 2小时', A: 16, duration: 120 },
  { name: 'moderate', label: '中雨情景', desc: '35mm/h, 3小时', A: 25, duration: 180 },
  { name: 'heavy', label: '大雨情景', desc: '50mm/h, 4小时', A: 35, duration: 240 },
  { name: 'extreme', label: '暴雨情景', desc: '80mm/h, 3小时', A: 50, duration: 180 }
]

const selectedScenario = ref('moderate')
const showAdvanced = ref(false)

const rainParams = reactive({
  A: 25,
  duration: 180,
  r: 0.4
})

/* ========== 模拟状态 ========== */
const isRunning = ref(false)
const analysisResult = ref(null)

/* ========== 场景初始化 ========== */
onMounted(() => {
  try {
    viewer = initViewer(sceneEl.value)
    setScene(viewer)
    
    // 启用相机控制
    viewer.scene.screenSpaceCameraController.enableRotate = true
    viewer.scene.screenSpaceCameraController.enableZoom = true
    viewer.scene.screenSpaceCameraController.enableTilt = true
    
    // 飞到管网中心
    const center = getNetworkCenter()
    setTimeout(() => {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(center.lon, center.lat, center.height),
        orientation: {
          heading: Cesium.Math.toRadians(0),
          pitch: Cesium.Math.toRadians(-45),
          roll: 0.0
        },
        duration: 2,
        complete: () => {
          visualizeNetwork()
          message.success('场景加载完成')
        }
      })
    }, 300)
    
  } catch (error) {
    console.error('场景初始化失败:', error)
    message.error('三维场景初始化失败')
  }
})

onUnmounted(() => {
  if (viewer) {
    viewer.destroy()
    viewer = null
  }
})

/* ========== 情景选择 ========== */
function selectScenario(scenario) {
  selectedScenario.value = scenario.name
  rainParams.A = scenario.A
  rainParams.duration = scenario.duration
  message.info(`已选择 ${scenario.label}`)
}

/* ========== 管网可视化 ========== */
function visualizeNetwork() {
  clearNetworkVisualization()
  if (!showNetwork.value) return
  
  const { nodes, conduits } = CUMT_NETWORK
  
  // 绘制节点
  nodes.forEach(node => {
    const position = Cesium.Cartesian3.fromDegrees(node.x, node.y, node.elevation)
    
    const entity = viewer.entities.add({
      position: position,
      point: {
        pixelSize: node.type === 'JUNCTION' ? 8 : 12,
        color: node.type === 'JUNCTION' ? 
          Cesium.Color.GOLD.withAlpha(0.9) : 
          Cesium.Color.RED.withAlpha(0.9),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2
      },
      label: {
        text: node.name,
        font: '11px sans-serif',
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -10),
        show: true
      }
    })
    
    networkEntities.push(entity)
  })
  
  // 绘制管道
  conduits.forEach(conduit => {
    const fromNode = nodes.find(n => n.name === conduit.fromNode)
    const toNode = nodes.find(n => n.name === conduit.toNode)
    
    if (fromNode && toNode) {
      const entity = viewer.entities.add({
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArrayHeights([
            fromNode.x, fromNode.y, fromNode.elevation,
            toNode.x, toNode.y, toNode.elevation
          ]),
          width: 3,
          material: new Cesium.PolylineGlowMaterialProperty({
            glowPower: 0.2,
            taperPower: 0.5,
            color: Cesium.Color.CYAN.withAlpha(0.8)
          })
        }
      })
      
      networkEntities.push(entity)
    }
  })
}

function clearNetworkVisualization() {
  networkEntities.forEach(entity => viewer.entities.remove(entity))
  networkEntities = []
}

function toggleNetwork() {
  showNetwork.value = !showNetwork.value
  if (showNetwork.value) {
    visualizeNetwork()
  } else {
    clearNetworkVisualization()
  }
}

/* ========== 淹没分析 ========== */
async function runAnalysis() {
  if (isRunning.value) return
  
  isRunning.value = true
  analysisResult.value = null
  clearFloodVisualization()
  
  try {
    // 生成降雨数据
    const rainfall = generateRainfall()
    
    // 调用SWMM模拟
    message.loading('正在运行水文模拟...', 0)
    
    const payload = {
      modelTitle: '矿大南湖校区淹没分析',
      startDate: getCurrentDate(),
      startTime: '00:00:00',
      endDate: getCurrentDate(),
      endTime: getEndTime(rainParams.duration),
      reportStep: '00:05:00',
      rainfall: rainfall,
      network: CUMT_NETWORK
    }
    
    const { data } = await axios.post('/api/swmm/run', payload)
    
    message.destroy()
    
    if (data.success) {
      message.success('模拟完成，正在分析结果...')
      
      // 获取并解析结果
      const { data: rptContent } = await axios.get(`/api/swmm/${data.runId}/rpt`, { responseType: 'text' })
      const floodData = parseFloodReport(rptContent)
      
      if (floodData.length > 0) {
        displayFlood(floodData)
        calculateResult(floodData)
        message.success(`发现 ${floodData.length} 个淹没节点`)
      } else {
        message.info('当前降雨条件下未发生淹没')
      }
    } else {
      message.error('模拟失败: ' + data.message)
    }
    
  } catch (error) {
    console.error('分析失败:', error)
    message.error('分析过程出错: ' + (error.message || '未知错误'))
  } finally {
    isRunning.value = false
  }
}

function generateRainfall() {
  const { A, duration, r } = rainParams
  const step = 5
  const steps = Math.floor(duration / step)
  const t_peak = duration * r
  const startDate = new Date()
  
  return Array.from({ length: steps + 1 }, (_, idx) => {
    const t_current = idx * step
    let intensity = 0
    
    let t_rel = 0
    if (t_current < t_peak) {
      t_rel = t_peak - t_current || 0.001
      const num = A * ((1 - 0.8) * t_rel / r + 10)
      const den = Math.pow(t_rel / r + 10, 0.8 + 1)
      intensity = num / den
    } else {
      t_rel = t_current - t_peak || 0.001
      const num = A * ((1 - 0.8) * t_rel / (1 - r) + 10)
      const den = Math.pow(t_rel / (1 - r) + 10, 0.8 + 1)
      intensity = num / den
    }
    
    const timeDate = new Date(startDate.getTime() + t_current * 60000)
    return {
      date: timeDate.toISOString().split('T')[0],
      time: timeDate.toTimeString().split(' ')[0],
      intensity: intensity * 60 // 转为mm/h
    }
  })
}

function parseFloodReport(rptText) {
  const floodData = []
  const floodSectionMatch = rptText.match(/Node Flooding Summary[\s\S]*?(?=\n\n|\*\*\*|$)/)
  
  if (!floodSectionMatch) return floodData
  
  const lines = floodSectionMatch[0].split('\n')
  
  for (let i = 3; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line || line.startsWith('-') || line.startsWith('*')) continue
    
    const parts = line.split(/\s+/)
    if (parts.length >= 6) {
      const nodeName = parts[0]
      const maxDepth = parseFloat(parts[5])
      const totalVolume = parseFloat(parts[4]) || 0
      
      if (maxDepth > 0) {
        const node = CUMT_NETWORK.nodes.find(n => n.name === nodeName)
        if (node) {
          floodData.push({
            node: nodeName,
            lon: node.x,
            lat: node.y,
            elevation: node.elevation,
            maxDepth: maxDepth,
            volume: totalVolume
          })
        }
      }
    }
  }
  
  return floodData
}

function displayFlood(floodData) {
  clearFloodVisualization()
  
  floodData.forEach(flood => {
    const { lon, lat, elevation, maxDepth, node } = flood
    const waterHeight = elevation + maxDepth
    const radius = Math.min(50 + maxDepth * 10, 80)
    
    const entity = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(lon, lat, waterHeight),
      ellipse: {
        semiMinorAxis: radius,
        semiMajorAxis: radius,
        height: waterHeight,
        material: Cesium.Color.DEEPSKYBLUE.withAlpha(0.5),
        outline: true,
        outlineColor: Cesium.Color.BLUE,
        outlineWidth: 2
      },
      label: {
        text: `${node}\n${maxDepth.toFixed(2)}m`,
        font: '12px sans-serif',
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -15)
      }
    })
    
    floodEntities.push(entity)
  })
  
  hasFlood.value = true
}

function clearFloodVisualization() {
  floodEntities.forEach(entity => viewer.entities.remove(entity))
  floodEntities = []
  hasFlood.value = false
}

function calculateResult(floodData) {
  const maxDepth = Math.max(...floodData.map(f => f.maxDepth))
  const totalVolume = floodData.reduce((sum, f) => sum + f.volume, 0)
  const floodedNodes = floodData.length
  const totalNodes = CUMT_NETWORK.nodes.filter(n => n.type === 'JUNCTION').length
  const drainageEfficiency = Math.round((1 - floodedNodes / totalNodes) * 100)
  
  analysisResult.value = {
    floodedNodes,
    maxDepth: maxDepth.toFixed(2),
    totalVolume: totalVolume.toFixed(1),
    drainageEfficiency
  }
}

function clearFlood() {
  clearFloodVisualization()
  analysisResult.value = null
}

function resetView() {
  const center = getNetworkCenter()
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(center.lon, center.lat, center.height),
    orientation: {
      heading: Cesium.Math.toRadians(0),
      pitch: Cesium.Math.toRadians(-45),
      roll: 0.0
    },
    duration: 1.5
  })
}

/* ========== 工具函数 ========== */
function getCurrentDate() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function getEndTime(durationMin) {
  const hours = Math.floor(durationMin / 60)
  const mins = durationMin % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00`
}

function getEfficiencyColor(percent) {
  if (percent >= 80) return '#52c41a'
  if (percent >= 60) return '#faad14'
  return '#f5222d'
}
</script>

<style scoped>
.scene-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
}

.control-panel {
  position: fixed;
  top: 140px;
  right: 20px;
  width: 360px;
  max-height: calc(100vh - 260px);
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(10px);
  border-radius: 8px;
  padding: 20px;
  color: white;
  overflow-y: auto;
  z-index: 1000;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
}

.control-panel::-webkit-scrollbar {
  width: 6px;
}

.control-panel::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.3);
  border-radius: 3px;
}

.panel-header {
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.panel-header h3 {
  margin: 0 0 10px 0;
  font-size: 20px;
  font-weight: bold;
  color: #fff;
}

.network-info {
  display: flex;
  gap: 15px;
  font-size: 13px;
  color: #aaa;
}

.panel-section {
  margin-bottom: 20px;
  padding: 15px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: bold;
  color: #fff;
}

.scenario-buttons {
  margin-top: 12px;
}

.advanced-params {
  margin-top: 12px;
}

.param-item {
  margin-bottom: 8px;
}

.param-item label {
  display: block;
  margin-bottom: 4px;
  font-size: 12px;
  color: #ccc;
}

.result-section {
  background: linear-gradient(135deg, rgba(24, 144, 255, 0.1), rgba(19, 194, 194, 0.1));
  border: 1px solid rgba(24, 144, 255, 0.3);
}

.result-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 12px;
}

.stat-item {
  text-align: center;
}

.stat-label {
  font-size: 11px;
  color: #aaa;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 20px;
  font-weight: bold;
  color: #1890ff;
}

.legend-section {
  background: rgba(255, 255, 255, 0.03);
}

.legend-items {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.legend-line {
  width: 16px;
  height: 3px;
  display: inline-block;
}
</style>
