import * as Cesium from "cesium";

// 距离测量工具类
class DistanceMeasurement {
  constructor(viewer) {
    this.viewer = viewer;
    this.positions = []; // 存储测量点
    this.labels = []; // 存储标签
    this.polylines = []; // 存储线段
    this.handler = null; // 事件处理器
    this.totalDistance = 0; // 总距离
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
        this.addLineSegment();
        this.updateDistanceLabel();
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // 右键结束测量
    this.handler.setInputAction(() => {
      if (this.positions.length > 1) {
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
        color: Cesium.Color.RED,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
      },
    });
    this.labels.push(point);
  }

  // 添加线段并计算距离
  addLineSegment() {
    const lastTwoPoints = this.positions.slice(-2);
    const polyline = this.viewer.entities.add({
      polyline: {
        positions: lastTwoPoints,
        width: 2,
        material: Cesium.Color.BLUE,
      },
    });
    this.polylines.push(polyline);

    const distance = Cesium.Cartesian3.distance(
      lastTwoPoints[0],
      lastTwoPoints[1]
    );
    this.totalDistance += distance;
  }

  // 更新距离标签
  updateDistanceLabel() {
    const midPoint = Cesium.Cartesian3.midpoint(
      this.positions[this.positions.length - 2],
      this.positions[this.positions.length - 1],
      new Cesium.Cartesian3()
    );
    this.labels.push(
      this.viewer.entities.add({
        position: midPoint,
        label: {
          text: `${this.totalDistance.toFixed(2)} m`,
          font: "14px sans-serif",
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -10),
        },
      })
    );
  }

  // 更新动态线
  updateDynamicLine(position) {
    if (this.dynamicLine) {
      this.viewer.entities.remove(this.dynamicLine);
    }
    this.dynamicLine = this.viewer.entities.add({
      polyline: {
        positions: [this.positions[this.positions.length - 1], position],
        width: 1,
        material: new Cesium.PolylineDashMaterialProperty({
          color: Cesium.Color.BLUE.withAlpha(0.5),
        }),
      },
    });
  }

  // 结束测量
  endMeasurement() {
    if (this.dynamicLine) {
      this.viewer.entities.remove(this.dynamicLine);
      this.dynamicLine = null;
    }
    if (this.handler) {
      this.handler.destroy();
      this.handler = null;
    }
  }

  // 清空测量数据
  clear() {
    this.totalDistance = 0;
    this.positions = [];
    this.labels.forEach((label) => this.viewer.entities.remove(label));
    this.polylines.forEach((line) => this.viewer.entities.remove(line));
    this.labels = [];
    this.polylines = [];
    if (this.dynamicLine) {
      this.viewer.entities.remove(this.dynamicLine);
      this.dynamicLine = null;
    }
    if (this.handler) {
      this.handler.destroy();
      this.handler = null;
    }
  }
}

// 导出测量函数
export function startDistanceMeasurement(viewer) {
  const measurement = new DistanceMeasurement(viewer);
  measurement.start();
  return measurement; // 返回实例以便后续控制
}
