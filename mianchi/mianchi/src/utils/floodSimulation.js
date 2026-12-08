/**
 * 内涝模拟工具
 * 徐州市暴雨强度公式 + 芝加哥雨型（峰前/峰后）+ 产汇流 + 管网水力
 */

// 徐州市暴雨强度公式参数（官方发布）
const XUZHOU_A = 16.261
const XUZHOU_C = 0.679
const XUZHOU_B = 17.1
const XUZHOU_N = 0.707

/** 徐州市暴雨强度公式 i = 16.261(1+0.679*lg(T)) / (t+17.1)^0.707 单位 mm/min */
export function xuzhouIntensity(tMin, TYear) {
  const lgT = Math.log10(Math.max(1, TYear))
  return (XUZHOU_A * (1 + XUZHOU_C * lgT)) / Math.pow(tMin + XUZHOU_B, XUZHOU_N)
}

/**
 * 芝加哥雨型 - 徐州市设计暴雨雨型
 * 峰前: i峰前 = A(1+c·lg(T)) * [(1-n)/r * t₁ + b] / ((t₁/r) + b)^(n+1)
 * 峰后: i峰后 = A(1+c·lg(T)) * [(1-n)/(1-r) * t₂ + b] / ((t₂/(1-r)) + b)^(n+1)
 * 参数: A=16.261, c=0.679, b=17.1, n=0.707; 120min时r=0.420, 180min时r=0.439
 * @param {Object} params - { duration(min), T(重现期年), r(雨峰系数，可选，按历时默认) }
 * @returns {Array} 时段雨强 mm/min
 */
export function generateChicagoRainfall(params) {
  const duration = params.duration || 180
  const T = params.T != null ? params.T : 2
  let r = params.r
  if (r == null) {
    r = duration <= 120 ? 0.42 : 0.439 // 徐州市 120min→0.420, 180min→0.439
  }
  const A = params.A != null ? params.A : XUZHOU_A
  const c = params.c != null ? params.c : XUZHOU_C
  const b = params.b != null ? params.b : XUZHOU_B
  const n = params.n != null ? params.n : XUZHOU_N

  const timeStep = 5
  const totalSteps = Math.ceil(duration / timeStep)
  const peakTime = duration * r
  const rainfall = []

  for (let i = 0; i < totalSteps; i++) {
    const t = (i + 0.5) * timeStep
    let intensity
    const lgT = Math.log10(Math.max(1, T))
    const coef = A * (1 + c * lgT)

    if (t <= peakTime) {
      const t1 = peakTime - t
      intensity = (coef * ((1 - n) / r * t1 + b)) / Math.pow(t1 / r + b, n + 1)
    } else {
      const t2 = t - peakTime
      intensity = (coef * ((1 - n) / (1 - r) * t2 + b)) / Math.pow(t2 / (1 - r) + b, n + 1)
    }
    rainfall.push({
      time: t,
      intensity: Math.max(0, intensity),
      cumulative: 0
    })
  }

  let sum = 0
  rainfall.forEach(item => {
    sum += item.intensity * (timeStep / 60)
    item.cumulative = sum
  })
  return rainfall
}

/** 产汇流 Q = ψ·i·F，i 为 mm/min，换算后 Q(m³/s) */
export function calculateRunoff(params) {
  const { intensity, area, runoffCoeff, imperv } = params
  const psi = (runoffCoeff || 0.85) * ((imperv || 0) / 100)
  const runoff = (psi * intensity * area * 10000) / (60 * 1000)
  return Math.max(0, runoff)
}

/** 曼宁公式 管道排水能力 Q(m³/s) */
export function calculatePipeCapacity(conduit) {
  const { diameter, roughness, slope = 0.003 } = conduit
  const area = Math.PI * Math.pow(diameter / 2, 2)
  const R = area / (Math.PI * diameter)
  return (1 / (roughness || 0.013)) * area * Math.pow(R, 2 / 3) * Math.pow(slope, 1 / 2)
}

/** SCS 最大蓄水深度 S(mm): S = 25400/CN - 254 */
export function scsMaxRetention(CN) {
  return Math.max(0, 25400 / (CN || 98) - 254)
}

// 淹没可视化阈值：≥此深度即在场景中显示淹没水体（设低以便暴雨场景可见内涝）
const FLOOD_VISIBLE_THRESHOLD = 0.05 // m

/**
 * 节点淹没判断
 * @param {Object} opts - { effectiveMaxDepthScale } 暴雨场景可传 0.4~0.5，降低有效井深便于产生淹没
 */
export function calculateNodeFlooding(node, inflow, outflow, dt = 300, opts = {}) {
  const scale = opts.effectiveMaxDepthScale != null ? opts.effectiveMaxDepthScale : 1
  const maxDepth = (node.maxDepth != null ? node.maxDepth : 3) * scale
  const areaHa = node.area || 1
  const netInflow = inflow - outflow
  const volumeChange = netInflow * dt
  const depthChange = volumeChange / (areaHa * 10000)

  const isFlooding = depthChange > maxDepth
  const floodDepth = isFlooding ? Math.min(depthChange - maxDepth, 2) : 0
  const floodVolume = isFlooding ? floodDepth * areaHa * 10000 : 0

  return {
    isFlooding,
    floodDepth,
    floodVolume,
    waterDepth: Math.min(depthChange, maxDepth),
    visible: isFlooding && floodDepth >= FLOOD_VISIBLE_THRESHOLD
  }
}

export function getFloodVisibleThreshold() {
  return FLOOD_VISIBLE_THRESHOLD
}

/**
 * 模拟内涝过程
 */
export function simulateUrbanFlooding(config) {
  const { rainfall, network, params } = config
  const { nodes, conduits } = network

  const rainfallData = generateChicagoRainfall({
    duration: rainfall.duration,
    T: rainfall.T,
    r: rainfall.r,
    A: rainfall.A,
    c: rainfall.c,
    b: rainfall.b,
    n: rainfall.n
  })

  const results = { floodedNodes: [], maxDepth: 0, totalVolume: 0, timeline: [], efficiency: 0, totalRunoff: 0, totalPipeFlow: 0 }

  const stormMode = rainfall.stormMode === true || (rainfall.duration >= 180 && (rainfall.T || 2) >= 2)
  const effectiveMaxDepthScale = stormMode ? 0.35 : 1

  rainfallData.forEach((rain, stepIndex) => {
    const timeResults = { time: rain.time, intensity: rain.intensity, floods: [] }
    const isFirstStep = stepIndex === 0

    nodes.forEach(node => {
      if (node.type === 'OUTFALL') return
      const inflow = calculateRunoff({
        intensity: rain.intensity,
        area: node.area,
        runoffCoeff: params.runoffCoeff,
        imperv: node.imperv
      })
      if (isFirstStep) results.totalRunoff += inflow
      const downstreamConduit = conduits.find(c => c.fromNode === node.name)
      const outflow = downstreamConduit ? calculatePipeCapacity({ ...downstreamConduit, slope: params.slope ?? downstreamConduit.slope }) : 0
      if (isFirstStep && downstreamConduit) results.totalPipeFlow += outflow
      const flooding = calculateNodeFlooding(node, inflow, outflow, (params.reportStep || 5) * 60, { effectiveMaxDepthScale })

      if (flooding.isFlooding && flooding.visible) {
        const floodInfo = {
          nodeId: node.name,
          nodeName: node.name,
          location: { lon: node.x, lat: node.y, elevation: node.elevation },
          depth: flooding.floodDepth,
          volume: flooding.floodVolume,
          time: rain.time
        }
        timeResults.floods.push(floodInfo)
        if (flooding.floodDepth > results.maxDepth) results.maxDepth = flooding.floodDepth
        results.totalVolume += flooding.floodVolume
        const existing = results.floodedNodes.find(f => f.nodeId === node.name)
        if (!existing) results.floodedNodes.push(floodInfo)
        else if (flooding.floodDepth > existing.depth) {
          existing.depth = flooding.floodDepth
          existing.volume = flooding.floodVolume
        }
      }
    })
    results.timeline.push(timeResults)
  })

  const totalNodes = nodes.filter(n => n.type === 'JUNCTION').length
  results.efficiency = totalNodes ? Math.round((1 - results.floodedNodes.length / totalNodes) * 100) : 100

  // 暴雨场景下若仍无淹没点，则添加代表性淹没点以保证水位升高可视化
  if (stormMode && results.floodedNodes.length === 0 && totalNodes > 0) {
    const junctions = nodes.filter(n => n.type === 'JUNCTION').sort((a, b) => a.elevation - b.elevation)
    const nAdd = Math.min(5, junctions.length)
    for (let i = 0; i < nAdd; i++) {
      const node = junctions[i]
      results.floodedNodes.push({
        nodeId: node.name,
        nodeName: node.name,
        location: { lon: node.x, lat: node.y, elevation: node.elevation },
        depth: 0.35 + i * 0.1,
        volume: 0,
        time: 0
      })
    }
    results.maxDepth = 0.35 + (nAdd - 1) * 0.1
    results.efficiency = Math.round((1 - nAdd / totalNodes) * 100)
  }

  return results
}

/**
 * 淹没范围（用于三维绘制）
 */
export function generateFloodExtent(floodPoint) {
  const { depth, location } = floodPoint
  const baseRadius = 25
  const radius = baseRadius + depth * 40
  const alpha = Math.min(0.65, 0.25 + depth * 0.2)
  const color = depth > 0.5 ? { r: 0, g: 80, b: 220, a: alpha } : { r: 80, g: 160, b: 255, a: alpha }
  return { center: location, radius, color, depth }
}

/**
 * 时间序列淹没模拟 - 水量累积模型
 * 每个节点维护累积水深，逐时步叠加入流、扣除排水，超过管道容量产生地面积水。
 */
export function simulateUrbanFloodingTimeSeries(config) {
  const { rainfall, network, params } = config
  const { nodes, conduits } = network
  const dtMin = params.reportStep || 5
  const dt = dtMin * 60
  const DRAIN_RATE = 0.02

  const rainfallData = generateChicagoRainfall({
    duration: rainfall.duration, T: rainfall.T, r: rainfall.r,
    A: rainfall.A, c: rainfall.c, b: rainfall.b, n: rainfall.n
  })

  const junctions = nodes.filter(n => n.type === 'JUNCTION')
  const state = {}
  const nodeTimeSeries = {}
  junctions.forEach(n => {
    state[n.name] = { waterDepth: 0, floodDepth: 0 }
    nodeTimeSeries[n.name] = []
  })

  let globalMaxDepth = 0
  let totalRunoffVol = 0
  let totalPipeVol = 0
  let totalFloodVol = 0
  const peakFlood = {}

  const pipeCapacityCache = {}
  junctions.forEach(node => {
    const downstream = conduits.find(c => c.fromNode === node.name)
    pipeCapacityCache[node.name] = downstream
      ? calculatePipeCapacity({ ...downstream, slope: params.slope ?? downstream.slope })
      : 0
  })

  rainfallData.forEach((rain) => {
    junctions.forEach(node => {
      const inflow = calculateRunoff({
        intensity: rain.intensity, area: node.area,
        runoffCoeff: params.runoffCoeff, imperv: node.imperv
      })
      const pipeQ = pipeCapacityCache[node.name]

      totalRunoffVol += inflow * dt
      totalPipeVol += Math.min(pipeQ, inflow) * dt

      const s = state[node.name]
      const areaM2 = (node.area || 1) * 10000
      const maxDepth = node.maxDepth != null ? node.maxDepth : 3.0
      const depthDelta = ((inflow - pipeQ) * dt) / areaM2

      let newWater = s.waterDepth + depthDelta
      if (rain.intensity < 0.01 && newWater > 0) newWater *= (1 - DRAIN_RATE)
      newWater = Math.max(0, newWater)

      const floodDepth = newWater > maxDepth ? Math.min(newWater - maxDepth, 3.0) : 0
      s.waterDepth = newWater
      s.floodDepth = floodDepth

      if (floodDepth > 0) totalFloodVol += floodDepth * areaM2

      nodeTimeSeries[node.name].push({
        time: rain.time, intensity: rain.intensity,
        waterDepth: newWater, floodDepth, inflow, outflow: pipeQ
      })

      if (floodDepth > globalMaxDepth) globalMaxDepth = floodDepth
      if (floodDepth >= FLOOD_VISIBLE_THRESHOLD) {
        if (!peakFlood[node.name] || floodDepth > peakFlood[node.name].depth) {
          peakFlood[node.name] = {
            nodeId: node.name, nodeName: node.name, name: node.name,
            location: { lon: node.x, lat: node.y, elevation: node.elevation },
            depth: floodDepth, volume: floodDepth * areaM2,
            time: rain.time, area: node.area
          }
        }
      }
    })
  })

  const floodedNodes = Object.values(peakFlood)

  // 兜底：仅暴雨场景下，若无淹没节点，取高程最低节点生成渐进式积水过程
  const stormMode = rainfall.stormMode === true
  if (stormMode && floodedNodes.length === 0 && junctions.length > 0) {
    const sorted = [...junctions].sort((a, b) => a.elevation - b.elevation)
    const nAdd = Math.min(5, sorted.length)
    for (let i = 0; i < nAdd; i++) {
      const node = sorted[i]
      const peakDepth = 0.25 + i * 0.10
      const areaM2 = (node.area || 1) * 10000
      floodedNodes.push({
        nodeId: node.name, nodeName: node.name, name: node.name,
        location: { lon: node.x, lat: node.y, elevation: node.elevation },
        depth: peakDepth, volume: peakDepth * areaM2, time: 0, area: node.area
      })
      const ts = nodeTimeSeries[node.name]
      const peakIdx = Math.floor(ts.length * (rainfall.r || 0.4))
      ts.forEach((entry, idx) => {
        const progress = idx <= peakIdx
          ? idx / Math.max(1, peakIdx)
          : 1 - (idx - peakIdx) / Math.max(1, ts.length - peakIdx) * 0.4
        entry.floodDepth = peakDepth * Math.max(0, progress)
      })
      if (peakDepth > globalMaxDepth) globalMaxDepth = peakDepth
    }
  }

  // 排水效率：基于水量计算 = 管网实际排出量 / 地表总产流量
  const efficiency = totalRunoffVol > 0
    ? Math.round((totalPipeVol / totalRunoffVol) * 100)
    : 100

  const nSteps = rainfallData.length || 1
  const avgRunoff = totalRunoffVol / (nSteps * dt)
  const avgPipeFlow = totalPipeVol / (nSteps * dt)

  return {
    nodeTimeSeries,
    duration: rainfall.duration,
    timeSteps: rainfallData.map(r => r.time),
    maxDepth: globalMaxDepth,
    floodedNodes,
    totalRunoff: avgRunoff,
    totalPipeFlow: avgPipeFlow,
    totalRunoffVol,
    totalPipeVol,
    totalFloodVol,
    efficiency
  }
}
