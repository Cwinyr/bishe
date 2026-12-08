import * as Cesium from "cesium";

// 角度测量工具类
class AngleMeasurement {
  constructor(viewer) {
    this.viewer = viewer;
    this.positions = []; // 存储测量点
    this.points = []; // 存储点实体
    this.polylines = []; // 存储线段实体
    this.label = null; // 角度标签
    this.handler = null; // 事件处理器
    this.dynamicLine = null; // 动态线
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
      }
      if (this.positions.length === 3) {
        this.showAngle();
        this.endMeasurement(); // 三个点后自动结束
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // 右键提前结束（可选）
    this.handler.setInputAction(() => {
      if (this.positions.length > 1) {
        this.endMeasurement();
      }
    }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);

    // 鼠标移动显示动态线
    this.handler.setInputAction((movement) => {
      if (this.positions.length === 0 || this.positions.length === 3) return;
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
        color: Cesium.Color.CYAN, // 使用青色区分于其他测量
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
      },
    });
    this.points.push(point);
  }

  // 添加线段
  addLineSegment() {
    const lastTwoPoints = this.positions.slice(-2);
    const polyline = this.viewer.entities.add({
      polyline: {
        positions: lastTwoPoints,
        width: 2,
        material: Cesium.Color.CYAN,
      },
    });
    this.polylines.push(polyline);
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
          color: Cesium.Color.CYAN.withAlpha(0.5),
        }),
      },
    });
  }

  // 计算并显示角度
  showAngle() {
    if (this.positions.length !== 3) return;

    const [p1, p2, p3] = this.positions; // 三个点：p1-p2 和 p2-p3 形成两条线段
    const vector1 = Cesium.Cartesian3.subtract(p2, p1, new Cesium.Cartesian3());
    const vector2 = Cesium.Cartesian3.subtract(p3, p2, new Cesium.Cartesian3());

    const dotProduct = Cesium.Cartesian3.dot(vector1, vector2);
    const mag1 = Cesium.Cartesian3.magnitude(vector1);
    const mag2 = Cesium.Cartesian3.magnitude(vector2);
    const cosTheta = dotProduct / (mag1 * mag2);
    const angleRadians = Math.acos(Math.min(Math.max(cosTheta, -1), 1)); // 限制范围避免 NaN
    const angleDegrees = Cesium.Math.toDegrees(angleRadians);

    // 显示角度标签在第二个点（顶点）附近
    if (this.label) {
      this.viewer.entities.remove(this.label);
    }
    this.label = this.viewer.entities.add({
      position: p2, // 角度显示在中间点
      label: {
        text: `${angleDegrees.toFixed(2)}°`,
        font: "14px sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -10), // 稍微偏移避免遮挡点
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
    this.positions = [];
    this.points.forEach((point) => this.viewer.entities.remove(point));
    this.points = [];
    this.polylines.forEach((line) => this.viewer.entities.remove(line));
    this.polylines = [];
    if (this.label) {
      this.viewer.entities.remove(this.label);
      this.label = null;
    }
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
export function startAngleMeasurement(viewer) {
  const measurement = new AngleMeasurement(viewer);
  measurement.start();
  return measurement;
}
