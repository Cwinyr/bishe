import * as Cesium from "cesium";

export function startPathRoaming(viewer, routeType, options = {}) {
  if (!Cesium) {
    console.error(
      "Cesium is not defined. Please ensure Cesium is properly loaded."
    );
    throw new Error("Cesium is not defined");
  }

  const {
    speed = routeType === 1 ? 500 : routeType === 2 ? 750 : 1000, // 路线1: 500m/s, 路线2: 750m/s, 最短路径: 1000m/s
    color = routeType === 1
      ? Cesium.Color.BLUE
      : routeType === 2
      ? Cesium.Color.GREEN
      : Cesium.Color.RED,
    maxPoints = routeType === "shortest" ? 2 : Infinity,
    viewMode = "thirdPerson", // 默认第三人称视角
  } = options;

  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  const positions = [];
  let pathEntity = null;
  let animationStartTime = null;
  let trackedEntity = null;
  let labelEntity = null;
  let preUpdateListener = null;

  // 创建路径实体
  const createPathEntity = () => {
    if (positions.length < 2) return;
    if (pathEntity) viewer.entities.remove(pathEntity);
    pathEntity = viewer.entities.add({
      polyline: {
        positions: positions,
        width: 3,
        material: color,
      },
    });
    console.log(`Path entity created for routeType: ${routeType}`);
  };

  // 计算路径总长度
  const computePathLength = () => {
    let totalLength = 0;
    for (let i = 1; i < positions.length; i++) {
      totalLength += Cesium.Cartesian3.distance(positions[i - 1], positions[i]);
    }
    return totalLength;
  };

  // 启动漫游动画
  const startRoaming = async () => {
    if (positions.length < 2) {
      console.warn("At least 2 points are required for roaming");
      return;
    }

    try {
      // 如果是最短路径，调整高度贴近地形
      if (routeType === "shortest") {
        const cartographics = positions.map((pos) =>
          Cesium.Cartographic.fromCartesian(pos)
        );
        let terrainProvider = viewer.terrainProvider;
        if (!terrainProvider || !terrainProvider.ready) {
          console.warn(
            "Terrain provider not ready, using default Cesium terrain"
          );
          terrainProvider = Cesium.createWorldTerrain();
        }
        let sampled;
        try {
          sampled = await Cesium.sampleTerrainMostDetailed(
            terrainProvider,
            cartographics
          );
        } catch (error) {
          console.error("Terrain sampling failed:", error);
          sampled = cartographics.map((pos) => ({
            longitude: pos.longitude,
            latitude: pos.latitude,
            height: 0,
          }));
        }
        positions.splice(
          0,
          positions.length,
          ...sampled.map((pos) =>
            Cesium.Cartesian3.fromRadians(
              pos.longitude,
              pos.latitude,
              pos.height + 10
            )
          )
        );
        createPathEntity();
      }

      const positionProperty = new Cesium.SampledPositionProperty();
      let totalTime = computePathLength() / speed; // 总时间（秒）
      let cumulativeTime = 0;

      for (let i = 1; i < positions.length; i++) {
        const distance = Cesium.Cartesian3.distance(
          positions[i - 1],
          positions[i]
        );
        const segmentTime = (distance / speed) * 1000; // 毫秒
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

      positionProperty.setInterpolationOptions({
        interpolationDegree: 1,
        interpolationAlgorithm: Cesium.LinearApproximation,
      });

      // 创建跟踪实体（无人机模型）
      if (trackedEntity) viewer.entities.remove(trackedEntity);
      trackedEntity = viewer.entities.add({
        position: positionProperty,
        orientation: new Cesium.VelocityOrientationProperty(positionProperty),
        model: {
          uri: "https://cesium.com/downloads/cesiumjs/releases/1.110/Assets/SampleData/models/CesiumDrone/CesiumDrone.glb",
          minimumPixelSize: 64,
          maximumScale: 200,
        },
      });

      // 添加进度标签
      labelEntity = viewer.entities.add({
        position: positionProperty,
        label: {
          text: new Cesium.CallbackProperty(() => {
            const currentTime = viewer.clock.currentTime;
            const elapsed = Cesium.JulianDate.secondsDifference(
              currentTime,
              animationStartTime
            );
            const progress = Math.min((elapsed / totalTime) * 100, 100).toFixed(
              1
            );
            return `Progress: ${progress}% | Mode: ${viewMode}`;
          }, false),
          font: "16px sans-serif",
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -20),
        },
      });

      // 动态更新相机视角
      viewer.trackedEntity = undefined; // 禁用默认跟踪
      preUpdateListener = () => {
        if (!trackedEntity || !viewer.clock.shouldAnimate) return;

        const time = viewer.clock.currentTime;
        const position = positionProperty.getValue(time);
        if (!position) return;

        const orientation = trackedEntity.orientation.getValue(time);
        if (!orientation) return;

        const transform = Cesium.Matrix4.fromRotationTranslation(
          Cesium.Matrix3.fromQuaternion(orientation),
          position
        );

        let cameraPosition;
        let heading, pitch, roll;

        switch (viewMode) {
          case "firstPerson":
            // 第一人称：相机位于模型位置，朝向前方
            cameraPosition = position;
            heading = Cesium.Math.toRadians(0); // 前进方向由模型朝向决定
            pitch = Cesium.Math.toRadians(-10); // 略向下
            roll = 0;
            break;
          case "topDown":
            // 俯视：相机位于模型上方
            cameraPosition = Cesium.Matrix4.multiplyByPoint(
              transform,
              new Cesium.Cartesian3(0, 0, 100), // 上方100米
              new Cesium.Cartesian3()
            );
            heading = Cesium.Math.toRadians(0);
            pitch = Cesium.Math.toRadians(-90); // 垂直向下
            roll = 0;
            break;
          case "thirdPerson":
          default:
            // 第三人称：相机位于模型后方50米，上方20米
            cameraPosition = Cesium.Matrix4.multiplyByPoint(
              transform,
              new Cesium.Cartesian3(-50, 0, 20), // 后方50米，上方20米
              new Cesium.Cartesian3()
            );
            heading = Cesium.Math.toRadians(0);
            pitch = Cesium.Math.toRadians(-30); // 向下30度
            roll = 0;
            break;
        }

        viewer.camera.setView({
          destination: cameraPosition,
          orientation: {
            heading,
            pitch,
            roll,
          },
        });
      };
      viewer.scene.preUpdate.addEventListener(preUpdateListener);

      viewer.clock.multiplier = 1;
      viewer.clock.shouldAnimate = true;

      console.log(
        `Roaming started for routeType: ${routeType}, totalTime: ${totalTime}s, viewMode: ${viewMode}`
      );

      // 动画结束时停止
      const onTick = () => {
        const currentTime = viewer.clock.currentTime;
        const elapsed = Cesium.JulianDate.secondsDifference(
          currentTime,
          animationStartTime
        );
        if (elapsed > totalTime) {
          viewer.entities.remove(trackedEntity);
          viewer.entities.remove(labelEntity);
          trackedEntity = null;
          labelEntity = null;
          viewer.scene.preUpdate.removeEventListener(preUpdateListener);
          viewer.clock.onTick.removeEventListener(onTick);
          viewer.clock.shouldAnimate = false;
          console.log(`Roaming ended for routeType: ${routeType}`);
        }
      };
      viewer.clock.onTick.addEventListener(onTick);
    } catch (error) {
      console.error(
        `Failed to start roaming for routeType: ${routeType}`,
        error
      );
    }
  };

  // 左键点击添加路径点
  handler.setInputAction((click) => {
    const cartesian = viewer.camera.pickEllipsoid(
      click.position,
      viewer.scene.globe.ellipsoid
    );
    if (!cartesian) {
      console.warn("Invalid click position");
      return;
    }

    if (positions.length < maxPoints) {
      positions.push(cartesian);
      console.log(`Point added: ${positions.length}/${maxPoints}`);
      if (positions.length >= 2) {
        createPathEntity();
      }
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  // 双击结束路径并启动漫游
  handler.setInputAction(() => {
    if (positions.length >= 2) {
      animationStartTime = Cesium.JulianDate.clone(viewer.clock.currentTime);
      startRoaming();
      handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
      handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
    } else {
      console.warn("Need at least 2 points to start roaming");
    }
  }, Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

  return {
    clear: () => {
      if (pathEntity) {
        viewer.entities.remove(pathEntity);
        pathEntity = null;
      }
      if (trackedEntity) {
        viewer.entities.remove(trackedEntity);
        trackedEntity = null;
      }
      if (labelEntity) {
        viewer.entities.remove(labelEntity);
        labelEntity = null;
      }
      if (preUpdateListener) {
        viewer.scene.preUpdate.removeEventListener(preUpdateListener);
        preUpdateListener = null;
      }
      positions.length = 0;
      animationStartTime = null;
      handler.destroy();
      viewer.clock.onTick.removeEventListener();
      viewer.clock.shouldAnimate = false;
      console.log(`Cleared routeType: ${routeType}`);
    },
  };
}

export function startShortestPath(viewer) {
  return startPathRoaming(viewer, "shortest", {
    speed: 1000,
    color: Cesium.Color.RED,
    maxPoints: 2,
    viewMode: "thirdPerson",
  });
}
