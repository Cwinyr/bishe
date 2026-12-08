import * as Cesium from "cesium";

export function startViewshedAnalysis(viewer, options = {}) {
  const {
    distance = 1000, // 视距（米）
    horizontalFov = Cesium.Math.toRadians(90), // 水平视场角
    verticalFov = Cesium.Math.toRadians(60), // 垂直视场角
  } = options;

  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  let observerPoint = null;
  let visibleEntities = [];
  let invisibleEntities = [];

  // 计算可视域
  const computeViewshed = (observerPosition) => {
    const observerCartographic =
      Cesium.Cartographic.fromCartesian(observerPosition);
    const observerHeight = observerCartographic.height;

    // 定义采样网格（以观察点为中心，覆盖视距范围）
    const gridSize = 20; // 网格分辨率
    const step = distance / gridSize;
    const positions = [];

    for (let i = -gridSize; i <= gridSize; i++) {
      for (let j = -gridSize; j <= gridSize; j++) {
        const offsetX = i * step;
        const offsetY = j * step;
        if (Math.sqrt(offsetX ** 2 + offsetY ** 2) <= distance) {
          const lng =
            Cesium.Math.toDegrees(observerCartographic.longitude) +
            offsetX / 111000;
          const lat =
            Cesium.Math.toDegrees(observerCartographic.latitude) +
            offsetY / 111000;
          positions.push(Cesium.Cartographic.fromDegrees(lng, lat, 0)); // 高度设为0（椭球表面）
        }
      }
    }

    // 观察点位置（略高以模拟观察者高度）
    const observerPos = Cesium.Cartesian3.fromRadians(
      observerCartographic.longitude,
      observerCartographic.latitude,
      observerHeight + 10 // 观察点略高
    );

    positions.forEach((pos) => {
      const targetPos = Cesium.Cartesian3.fromRadians(
        pos.longitude,
        pos.latitude,
        0
      ); // 目标点在椭球表面
      const direction = Cesium.Cartesian3.subtract(
        targetPos,
        observerPos,
        new Cesium.Cartesian3()
      );
      const distanceToTarget = Cesium.Cartesian3.magnitude(direction);

      // 检查角度是否在视场内
      const observerHeading = viewer.camera.heading;
      const directionNormalized = Cesium.Cartesian3.normalize(
        direction,
        new Cesium.Cartesian3()
      );
      const observerForward = Cesium.Cartesian3.fromElements(
        Math.cos(observerHeading),
        Math.sin(observerHeading),
        0,
        new Cesium.Cartesian3()
      );
      const horizontalAngle = Math.acos(
        Cesium.Cartesian3.dot(directionNormalized, observerForward)
      );
      const verticalAngle = Math.acos(
        Cesium.Cartesian3.dot(directionNormalized, Cesium.Cartesian3.UNIT_Z)
      );

      if (
        horizontalAngle > horizontalFov / 2 ||
        verticalAngle > verticalFov / 2
      ) {
        // 不在视场内，标记为不可见
        const center = Cesium.Cartesian3.fromRadians(
          pos.longitude,
          pos.latitude,
          0
        );
        const entity = viewer.entities.add({
          position: center,
          ellipse: {
            semiMajorAxis: step / 2,
            semiMinorAxis: step / 2,
            material: Cesium.Color.RED.withAlpha(0.5),
          },
        });
        invisibleEntities.push(entity);
        return;
      }

      // 视线分析：检查是否有遮挡（无地形，基于椭球表面）
      let isVisible = true;
      const ray = new Cesium.Ray(observerPos, direction);
      for (let d = step; d < distanceToTarget; d += step) {
        const testPoint = Cesium.Ray.getPoint(ray, d, new Cesium.Cartesian3());
        const testCartographic = Cesium.Cartographic.fromCartesian(testPoint);
        const ellipsoidHeight =
          viewer.scene.globe.ellipsoid.cartographicToCartesian(
            Cesium.Cartographic.fromDegrees(
              Cesium.Math.toDegrees(testCartographic.longitude),
              Cesium.Math.toDegrees(testCartographic.latitude),
              0
            )
          ).z;

        // 如果测试点低于椭球表面，则不可见
        if (testPoint.z < ellipsoidHeight) {
          isVisible = false;
          break;
        }
      }

      // 创建可见或不可见区域的实体
      const center = Cesium.Cartesian3.fromRadians(
        pos.longitude,
        pos.latitude,
        0
      );
      const entity = viewer.entities.add({
        position: center,
        ellipse: {
          semiMajorAxis: step / 2,
          semiMinorAxis: step / 2,
          material: isVisible
            ? Cesium.Color.GREEN.withAlpha(0.5)
            : Cesium.Color.RED.withAlpha(0.5),
        },
      });

      if (isVisible) {
        visibleEntities.push(entity);
      } else {
        invisibleEntities.push(entity);
      }
    });
  };

  // 左键点击选择观察点
  handler.setInputAction((click) => {
    const cartesian = viewer.camera.pickEllipsoid(
      click.position,
      viewer.scene.globe.ellipsoid
    );
    if (!cartesian) return;

    observerPoint = viewer.entities.add({
      position: cartesian,
      point: {
        pixelSize: 10,
        color: Cesium.Color.BLUE,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
      },
    });

    computeViewshed(cartesian);
    handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  return {
    clear: () => {
      if (observerPoint) viewer.entities.remove(observerPoint);
      visibleEntities.forEach((entity) => viewer.entities.remove(entity));
      invisibleEntities.forEach((entity) => viewer.entities.remove(entity));
      observerPoint = null;
      visibleEntities = [];
      invisibleEntities = [];
      handler.destroy();
    },
  };
}
