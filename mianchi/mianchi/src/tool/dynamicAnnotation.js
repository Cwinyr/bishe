import * as Cesium from "cesium";

export function startDynamicAnnotation(viewer, options = {}) {
  if (!Cesium) {
    throw new Error(
      "Cesium is not defined. Please ensure Cesium is properly loaded."
    );
  }

  const {
    speed = 100, // 移动速度（米/秒）
    loop = true, // 是否循环
  } = options;

  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  const positions = [];
  let pathEntity = null;
  let dynamicEntity = null;
  let animationStartTime = null;

  // 创建路径实体
  const createPathEntity = () => {
    if (positions.length < 2) return;
    pathEntity = viewer.entities.add({
      polyline: {
        positions: positions,
        width: 3,
        material: Cesium.Color.YELLOW,
      },
    });
  };

  // 计算路径总长度
  const computePathLength = () => {
    let totalLength = 0;
    for (let i = 1; i < positions.length; i++) {
      totalLength += Cesium.Cartesian3.distance(positions[i - 1], positions[i]);
    }
    return totalLength;
  };

  // 创建动态标注
  const createDynamicAnnotation = () => {
    if (positions.length < 2) return;

    const positionProperty = new Cesium.SampledPositionProperty();
    let totalTime = computePathLength() / speed; // 总时间（秒）
    const segmentTimes = [];
    let cumulativeTime = 0;

    // 为每个路径段分配时间
    for (let i = 1; i < positions.length; i++) {
      const distance = Cesium.Cartesian3.distance(
        positions[i - 1],
        positions[i]
      );
      const segmentTime = (distance / speed) * 1000; // 转换为毫秒
      segmentTimes.push(segmentTime);
      positionProperty.addSample(
        Cesium.JulianDate.addSeconds(
          animationStartTime,
          cumulativeTime / 1000,
          new Cesium.JulianDate()
        ),
        positions[i - 1]
      );
      cumulativeTime += segmentTime;
      if (i === positions.length - 1) {
        positionProperty.addSample(
          Cesium.JulianDate.addSeconds(
            animationStartTime,
            cumulativeTime / 1000,
            new Cesium.JulianDate()
          ),
          positions[i]
        );
      }
    }

    dynamicEntity = viewer.entities.add({
      position: positionProperty,
      point: {
        pixelSize: 10,
        color: Cesium.Color.RED,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
      },
      orientation: new Cesium.VelocityOrientationProperty(positionProperty), // 朝向跟随路径
    });

    // 设置动画循环
    if (loop) {
      positionProperty.setInterpolationOptions({
        interpolationDegree: 1,
        interpolationAlgorithm: Cesium.LinearApproximation,
      });
      viewer.clock.multiplier = 1;
      viewer.clock.shouldAnimate = true;
      viewer.clock.onTick.addEventListener(() => {
        const currentTime = viewer.clock.currentTime;
        const elapsed = Cesium.JulianDate.secondsDifference(
          currentTime,
          animationStartTime
        );
        if (elapsed > totalTime) {
          animationStartTime = Cesium.JulianDate.clone(currentTime);
          createDynamicAnnotation(); // 重启动画
        }
      });
    }
  };

  // 左键点击添加路径点
  handler.setInputAction((click) => {
    const cartesian = viewer.camera.pickEllipsoid(
      click.position,
      viewer.scene.globe.ellipsoid
    );
    if (!cartesian) return;

    positions.push(cartesian);
    if (positions.length >= 2) {
      if (pathEntity) viewer.entities.remove(pathEntity);
      createPathEntity();
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  // 双击结束路径并启动动画
  handler.setInputAction(() => {
    if (positions.length >= 2) {
      animationStartTime = Cesium.JulianDate.clone(viewer.clock.currentTime);
      createDynamicAnnotation();
      handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
      handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
    }
  }, Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

  return {
    clear: () => {
      if (pathEntity) viewer.entities.remove(pathEntity);
      if (dynamicEntity) viewer.entities.remove(dynamicEntity);
      positions.length = 0;
      pathEntity = null;
      dynamicEntity = null;
      animationStartTime = null;
      handler.destroy();
      viewer.clock.onTick.removeEventListener();
    },
  };
}
