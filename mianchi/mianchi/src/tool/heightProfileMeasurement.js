import * as Cesium from "cesium";

// 高度剖面测量工具类
class HeightProfileMeasurement {
  constructor(viewer) {
    this.viewer = viewer;
    this.positions = []; // 存储测量点
    this.points = []; // 存储点实体
    this.polylines = []; // 存储线段实体
    this.label = null; // 高度差标签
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

      if (this.positions.length === 2) {
        this.addLineSegment();
        this.showHeightDifference();
        this.endMeasurement(); // 两个点后自动结束
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // 右键提前结束（可选）
    this.handler.setInputAction(() => {
      if (this.positions.length > 0) {
        this.endMeasurement();
      }
    }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);

    // 鼠标移动显示动态线
    this.handler.setInputAction((movement) => {
      if (this.positions.length === 0 || this.positions.length === 2) return;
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
        color: Cesium.Color.MAGENTA, // 使用品红色区分于其他测量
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
        material: Cesium.Color.MAGENTA,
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
          color: Cesium.Color.MAGENTA.withAlpha(0.5),
        }),
      },
    });
  }

  // 计算并显示高度差
  showHeightDifference() {
    if (this.positions.length !== 2) return;

    const [p1, p2] = this.positions; // 两个点
    const ellipsoid = this.viewer.scene.globe.ellipsoid;
    const cartographic1 = ellipsoid.cartesianToCartographic(p1);
    const cartographic2 = ellipsoid.cartesianToCartographic(p2);

    const height1 = cartographic1.height; // 第一个点的高度
    const height2 = cartographic2.height; // 第二个点的高度
    const heightDiff = Math.abs(height2 - height1); // 高度差（绝对值）

    // 计算线段中点用于显示标签
    const midPoint = Cesium.Cartesian3.midpoint(
      p1,
      p2,
      new Cesium.Cartesian3()
    );

    if (this.label) {
      this.viewer.entities.remove(this.label);
    }
    this.label = this.viewer.entities.add({
      position: midPoint, // 标签显示在线段中点
      label: {
        text: `${heightDiff.toFixed(2)} m`, // 显示高度差，单位米
        font: "14px sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -10), // 稍微偏移避免遮挡线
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
export function startHeightProfileMeasurement(viewer) {
  const measurement = new HeightProfileMeasurement(viewer);
  measurement.start();
  return measurement;
}
