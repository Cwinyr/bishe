import * as Cesium from "cesium";

// 面积测量工具类
class AreaMeasurement {
  constructor(viewer) {
    this.viewer = viewer;
    this.positions = []; // 存储测量点
    this.points = []; // 存储点实体
    this.polyline = null; // 动态折线
    this.polygon = null; // 多边形实体
    this.label = null; // 面积标签
    this.handler = null; // 事件处理器
  }

  // 开始测量
  start() {
    const { viewer } = this;
    this.clear(); // 清空之前的测量数据
    this.handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);

    // 左键点击添加点
    this.handler.setInputAction((click) => {
      const cartesian = viewer.scene.pickPosition(click.position);
      if (!Cesium.defined(cartesian)) return;

      this.positions.push(cartesian);
      this.addPoint(cartesian);

      if (this.positions.length > 1) {
        this.updatePolyline();
      }
      if (this.positions.length > 2) {
        this.updatePolygonAndLabel();
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // 右键结束测量
    this.handler.setInputAction(() => {
      if (this.positions.length > 2) {
        this.endMeasurement();
      }
    }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);

    // 鼠标移动显示动态线
    this.handler.setInputAction((movement) => {
      if (this.positions.length === 0) return;
      const cartesian = viewer.scene.pickPosition(movement.endPosition);
      if (!Cesium.defined(cartesian)) return;

      this.updateDynamicLine(cartesian);
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);
  }

  // 添加点
  addPoint(position) {
    const point = this.viewer.entities.add({
      position,
      point: {
        pixelSize: 8,
        color: Cesium.Color.YELLOW,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
      },
    });
    this.points.push(point);
  }

  // 更新动态折线
  updatePolyline() {
    if (this.polyline) {
      this.viewer.entities.remove(this.polyline);
    }
    this.polyline = this.viewer.entities.add({
      polyline: {
        positions: this.positions,
        width: 2,
        material: Cesium.Color.GREEN,
      },
    });
  }

  // 更新多边形和面积标签
  updatePolygonAndLabel() {
    if (this.polygon) {
      this.viewer.entities.remove(this.polygon);
    }
    if (this.label) {
      this.viewer.entities.remove(this.label);
    }

    // 创建多边形
    this.polygon = this.viewer.entities.add({
      polygon: {
        hierarchy: new Cesium.PolygonHierarchy(this.positions),
        material: Cesium.Color.GREEN.withAlpha(0.3),
        outline: true,
        outlineColor: Cesium.Color.GREEN,
        outlineWidth: 2,
      },
    });

    // 计算面积并显示标签
    const area = this.calculateArea(this.positions);
    const centroid = this.calculateCentroid(this.positions);
    this.label = this.viewer.entities.add({
      position: centroid,
      label: {
        text: `${area.toFixed(2)} ㎡`,
        font: "14px sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.CENTER,
        pixelOffset: new Cesium.Cartesian2(0, 0),
        show: true, // 确保标签显示
      },
    });
  }

  // 更新动态线（鼠标移动时）
  updateDynamicLine(position) {
    if (this.polyline) {
      const dynamicPositions = [...this.positions, position];
      this.polyline.polyline.positions = dynamicPositions;
    }
  }

  // 计算面积（改进版，使用投影平面计算）
  calculateArea(positions) {
    if (positions.length < 3) return 0;

    const ellipsoid = this.viewer.scene.globe.ellipsoid;
    const cartographics = positions.map((pos) =>
      ellipsoid.cartesianToCartographic(pos)
    );

    // 将经纬度转换为平面坐标（简化计算）
    let area = 0;
    for (let i = 0; i < cartographics.length; i++) {
      const j = (i + 1) % cartographics.length;
      area +=
        cartographics[i].longitude * cartographics[j].latitude -
        cartographics[j].longitude * cartographics[i].latitude;
    }
    area = (Math.abs(area) * ellipsoid.radii.x * ellipsoid.radii.y) / 2;
    return area; // 返回平方米
  }

  // 计算多边形质心
  calculateCentroid(positions) {
    return Cesium.BoundingSphere.fromPoints(positions).center;
  }

  // 结束测量
  endMeasurement() {
    if (this.handler) {
      this.handler.destroy();
      this.handler = null;
    }
  }

  // 清空测量数据
  clear() {
    this.positions = [];
    this.points.forEach((point) => this.viewer.entities.remove(point));
    this.points = [];
    if (this.polyline) {
      this.viewer.entities.remove(this.polyline);
      this.polyline = null;
    }
    if (this.polygon) {
      this.viewer.entities.remove(this.polygon);
      this.polygon = null;
    }
    if (this.label) {
      this.viewer.entities.remove(this.label);
      this.label = null;
    }
    if (this.handler) {
      this.handler.destroy();
      this.handler = null;
    }
  }
}

// 导出测量函数
export function startAreaMeasurement(viewer) {
  const measurement = new AreaMeasurement(viewer);
  measurement.start();
  return measurement;
}
