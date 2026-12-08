/**
 * 矿大南湖校区排水管网数据
 * 节点坐标与 BIM 管网模型对齐，覆盖模型实际范围
 * 拓扑：主干管(NW→SE) + 北侧支线(宿舍区) + 南侧支线(教学区) + 西南低洼区(绿地) + 东侧支线
 */

export const CUMT_NETWORK = {
  nodes: [
    // ---- 主干管 (西北→东南，汇集各支线，管径递增) ----
    { name: 'J1',  type: 'JUNCTION', x: 117.1365, y: 34.2205, elevation: 54.0, maxDepth: 3.0, area: 6.0,  width: 80,  imperv: 82 },
    { name: 'J2',  type: 'JUNCTION', x: 117.1385, y: 34.2190, elevation: 53.0, maxDepth: 3.0, area: 8.0,  width: 90,  imperv: 85 },
    { name: 'J3',  type: 'JUNCTION', x: 117.1405, y: 34.2175, elevation: 52.0, maxDepth: 3.5, area: 12.0, width: 120, imperv: 88 },
    { name: 'J4',  type: 'JUNCTION', x: 117.1425, y: 34.2160, elevation: 51.0, maxDepth: 3.5, area: 10.0, width: 100, imperv: 86 },
    { name: 'J5',  type: 'JUNCTION', x: 117.1445, y: 34.2145, elevation: 50.0, maxDepth: 4.0, area: 11.0, width: 110, imperv: 87 },
    { name: 'J6',  type: 'JUNCTION', x: 117.1460, y: 34.2130, elevation: 49.0, maxDepth: 4.0, area: 9.0,  width: 95,  imperv: 85 },

    // ---- 北侧支线（宿舍区） ----
    { name: 'J7',  type: 'JUNCTION', x: 117.1375, y: 34.2210, elevation: 54.5, maxDepth: 2.5, area: 5.0,  width: 60,  imperv: 80 },
    { name: 'J8',  type: 'JUNCTION', x: 117.1400, y: 34.2200, elevation: 53.5, maxDepth: 2.5, area: 7.0,  width: 70,  imperv: 83 },
    { name: 'J9',  type: 'JUNCTION', x: 117.1430, y: 34.2190, elevation: 52.5, maxDepth: 3.0, area: 6.5,  width: 75,  imperv: 84 },

    // ---- 南侧支线（教学区） ----
    { name: 'J10', type: 'JUNCTION', x: 117.1370, y: 34.2175, elevation: 53.0, maxDepth: 2.5, area: 5.5,  width: 65,  imperv: 88 },
    { name: 'J11', type: 'JUNCTION', x: 117.1395, y: 34.2160, elevation: 51.5, maxDepth: 3.0, area: 8.0,  width: 80,  imperv: 90 },
    { name: 'J12', type: 'JUNCTION', x: 117.1420, y: 34.2145, elevation: 50.5, maxDepth: 3.0, area: 7.5,  width: 75,  imperv: 87 },

    // ---- 西南低洼区（绿地/运动场，不透水率低，易积水） ----
    { name: 'J13', type: 'JUNCTION', x: 117.1355, y: 34.2165, elevation: 52.0, maxDepth: 2.0, area: 4.0,  width: 50,  imperv: 55 },
    { name: 'J14', type: 'JUNCTION', x: 117.1380, y: 34.2150, elevation: 50.5, maxDepth: 2.5, area: 5.0,  width: 55,  imperv: 60 },

    // ---- 东侧支线 ----
    { name: 'J15', type: 'JUNCTION', x: 117.1450, y: 34.2175, elevation: 51.5, maxDepth: 3.0, area: 6.0,  width: 70,  imperv: 82 },

    // ---- 出水口（南湖方向） ----
    { name: 'O1',  type: 'OUTFALL',  x: 117.1475, y: 34.2115, elevation: 47.0, maxDepth: 0.0, area: 0.0,  width: 0,   imperv: 0 }
  ],

  conduits: [
    // 主干管（管径从上游 0.6m 递增到出水口 1.8m）
    { name: 'C1',  fromNode: 'J1',  toNode: 'J2',  length: 200, shape: 'CIRCULAR', diameter: 0.6, roughness: 0.013 },
    { name: 'C2',  fromNode: 'J2',  toNode: 'J3',  length: 200, shape: 'CIRCULAR', diameter: 0.8, roughness: 0.013 },
    { name: 'C3',  fromNode: 'J3',  toNode: 'J4',  length: 200, shape: 'CIRCULAR', diameter: 1.0, roughness: 0.013 },
    { name: 'C4',  fromNode: 'J4',  toNode: 'J5',  length: 200, shape: 'CIRCULAR', diameter: 1.2, roughness: 0.013 },
    { name: 'C5',  fromNode: 'J5',  toNode: 'J6',  length: 200, shape: 'CIRCULAR', diameter: 1.5, roughness: 0.013 },
    { name: 'C6',  fromNode: 'J6',  toNode: 'O1',  length: 250, shape: 'CIRCULAR', diameter: 1.8, roughness: 0.013 },

    // 北侧支线→主干
    { name: 'C7',  fromNode: 'J7',  toNode: 'J1',  length: 180, shape: 'CIRCULAR', diameter: 0.5, roughness: 0.013 },
    { name: 'C8',  fromNode: 'J8',  toNode: 'J3',  length: 250, shape: 'CIRCULAR', diameter: 0.6, roughness: 0.013 },
    { name: 'C9',  fromNode: 'J9',  toNode: 'J4',  length: 300, shape: 'CIRCULAR', diameter: 0.7, roughness: 0.013 },

    // 南侧支线→主干
    { name: 'C10', fromNode: 'J10', toNode: 'J2',  length: 200, shape: 'CIRCULAR', diameter: 0.5, roughness: 0.013 },
    { name: 'C11', fromNode: 'J11', toNode: 'J3',  length: 180, shape: 'CIRCULAR', diameter: 0.6, roughness: 0.013 },
    { name: 'C12', fromNode: 'J12', toNode: 'J5',  length: 200, shape: 'CIRCULAR', diameter: 0.7, roughness: 0.013 },

    // 西南低洼区→主干（管径小，易满管溢流）
    { name: 'C13', fromNode: 'J13', toNode: 'J14', length: 280, shape: 'CIRCULAR', diameter: 0.4, roughness: 0.013 },
    { name: 'C14', fromNode: 'J14', toNode: 'J3',  length: 350, shape: 'CIRCULAR', diameter: 0.5, roughness: 0.013 },

    // 东侧支线→主干
    { name: 'C15', fromNode: 'J15', toNode: 'J5',  length: 300, shape: 'CIRCULAR', diameter: 0.6, roughness: 0.013 }
  ]
}

/**
 * 获取管网统计信息
 */
export function getNetworkStats() {
  const junctions = CUMT_NETWORK.nodes.filter(n => n.type === 'JUNCTION')
  return {
    totalNodes: CUMT_NETWORK.nodes.length,
    junctions: junctions.length,
    outfalls: CUMT_NETWORK.nodes.filter(n => n.type === 'OUTFALL').length,
    totalConduits: CUMT_NETWORK.conduits.length,
    totalArea: junctions.reduce((sum, n) => sum + (n.area || 0), 0).toFixed(1),
    avgImperv: (junctions.reduce((sum, n) => sum + n.imperv, 0) / junctions.length).toFixed(1)
  }
}

/**
 * 获取管网中心点（用于相机定位）
 */
export function getNetworkCenter() {
  const nodes = CUMT_NETWORK.nodes.filter(n => n.type === 'JUNCTION')
  const centerX = nodes.reduce((sum, n) => sum + n.x, 0) / nodes.length
  const centerY = nodes.reduce((sum, n) => sum + n.y, 0) / nodes.length
  return { lon: centerX, lat: centerY, height: 1500 }
}
