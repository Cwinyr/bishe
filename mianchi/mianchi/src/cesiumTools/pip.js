import * as Cesium from "cesium";
import axios from "axios";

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

// 主可视化函数
export const visualizePipelineSimple = async (viewer, url) => {
  if (!viewer) {
    console.error("Viewer is not initialized");
    return;
  }

  try {
    viewer.scene.globe.depthTestAgainstTerrain = true;
    const response = await axios.get(url);
    const data = response.data;

    // 创建管点（节点）
    data.features.forEach((feature) => {
      if (feature.geometry.type === "Point") {
        const prop = feature.properties;
        const coords = feature.geometry.coordinates;

        viewer.entities.add({
          id: prop.id,
          name: prop.type,
          position: Cesium.Cartesian3.fromDegrees(
            coords[0],
            coords[1],
            prop.elevation || 0
          ),
          point: {
            pixelSize: 10,
            color: NODE_COLORS[prop.type] || Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 1,
          },
          label: {
            text: prop.id,
            font: "12pt sans-serif",
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            outlineWidth: 2,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            pixelOffset: new Cesium.Cartesian2(0, -10),
          },
        });
      }
    });

    // 创建管线
    data.features.forEach((feature) => {
      if (feature.geometry.type === "LineString") {
        const prop = feature.properties;
        const coords = feature.geometry.coordinates;

        // 转换为带高度的坐标数组
        const positions = coords.map((coord) => [
          coord[0],
          coord[1],
          prop.elevation || 0,
        ]);

        viewer.entities.add({
          id: prop.id,
          name: prop.type,
          polyline: {
            positions: Cesium.Cartesian3.fromDegreesArrayHeights(
              positions.flat()
            ),
            width: 5,
            material:
              PIPE_COLORS[prop.type] || Cesium.Color.GRAY.withAlpha(0.5),
            clampToGround: false,
          },
        });
      }
    });

    // 自动调整视角
    const entities = viewer.entities.values;
    if (entities.length > 0) {
      viewer.zoomTo(entities);
    }

    console.log(`可视化完成，共加载${data.features.length}个要素`);
  } catch (error) {
    console.error("Error loading pipeline data:", error);
    throw error;
  }
};

// 使用示例
// const viewer = new Cesium.Viewer('cesiumContainer');
// visualizePipelineSimple(viewer, '/api/pipeline.json');
