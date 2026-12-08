import * as Cesium from "cesium";

// 默认开挖贴图
const DEFAULT_EXCAVATION_TEXTURE = "/src/assets/ground.png";
const DEFAULT_WALL_TEXTURE = "/src/assets/wall1.png";
const DEFAULT_DEPTH = 50; // 默认深度（米）
const MIN_POINTS = 3; // 最小点数构成多边形
const TEMP_POLYGON_ID = "excavation-polygon"; // 临时多边形 ID

export const startExcavationAnalysis = (viewer, options = {}) => {
  // 合并默认选项
  const {
    depth = DEFAULT_DEPTH,
    positions = [], // 初始点列表（可选）
    groundTextureUrl = DEFAULT_EXCAVATION_TEXTURE,
    wallTextureUrl = DEFAULT_WALL_TEXTURE,
    onComplete = () => {}, // 完成回调
  } = options;

  let points = positions.slice(); // 存储用户点击的点
  let excavationPrimitive = null; // 开挖图元
  let handler = null; // 事件处理器
  let isProcessingClick = false; // 防抖标志
  let debugEntities = []; // 调试实体（点和线）

  // 清除开挖
  const clear = () => {
    if (excavationPrimitive) {
      viewer.scene.primitives.remove(excavationPrimitive);
      excavationPrimitive = null;
    }
    if (handler) {
      handler.destroy();
      handler = null;
    }
    points = [];
    // 移除临时多边形
    const tempEntity = viewer.entities.getById(TEMP_POLYGON_ID);
    if (tempEntity) {
      viewer.entities.remove(tempEntity);
    }
    // 移除调试实体
    debugEntities.forEach((entity) => viewer.entities.remove(entity));
    debugEntities = [];
  };

  // 如果有初始点，直接创建开挖
  if (positions.length >= MIN_POINTS) {
    createExcavation(points, depth);
  } else {
    // 设置交互式点选
    setupInteractiveExcavation();
  }

  // 创建开挖效果
  async function createExcavation(positions, depth) {
    clear();

    try {
      // 预加载纹理，提供回退
      let groundImage = await Cesium.Resource.fetchImage(
        groundTextureUrl
      ).catch(() => {
        console.warn("Failed to load ground texture, using fallback");
        return Cesium.Color.RED.toCssColorString(); // 回退到红色
      });
      let wallImage = await Cesium.Resource.fetchImage(wallTextureUrl).catch(
        () => {
          console.warn("Failed to load wall texture, using fallback");
          return Cesium.Color.BLUE.toCssColorString(); // 回退到蓝色
        }
      );

      // 创建开挖几何体
      excavationPrimitive = viewer.scene.primitives.add(
        new Cesium.Primitive({
          geometryInstances: createExcavationGeometry(positions, depth),
          appearance: new Cesium.MaterialAppearance({
            material: createExcavationMaterial(groundImage, wallImage, depth),
            translucent: false,
            closed: true,
          }),
          asynchronous: false,
        })
      );

      // 强制渲染
      viewer.scene.requestRender();

      onComplete(); // 通知完成
    } catch (error) {
      console.error("Failed to create excavation:", error);
    }
  }

  // 设置交互式点选
  function setupInteractiveExcavation() {
    handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    points = [];

    // 左键点击添加点
    handler.setInputAction((movement) => {
      if (isProcessingClick) return; // 防止快速点击
      isProcessingClick = true;

      const ray = viewer.camera.getPickRay(movement.position);
      const position = viewer.scene.globe.pick(ray, viewer.scene);
      if (position) {
        points.push(position);
        // 添加调试点
        const debugPoint = viewer.entities.add({
          position: position,
          point: {
            pixelSize: 10,
            color: Cesium.Color.YELLOW,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
          },
        });
        debugEntities.push(debugPoint);
        updateTempPolygon();
      }

      // 短暂延迟后重置防抖标志
      setTimeout(() => {
        isProcessingClick = false;
      }, 100);
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // 右键点击完成绘制
    handler.setInputAction(() => {
      if (points.length >= MIN_POINTS) {
        createExcavation(points, depth);
      } else {
        console.warn("至少需要3个点来定义开挖区域");
      }
    }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);

    // 返回清理方法
    return {
      clear,
    };
  }

  // 更新临时多边形（绘制过程中显示）
  function updateTempPolygon() {
    // 移除旧的临时多边形
    const tempEntity = viewer.entities.getById(TEMP_POLYGON_ID);
    if (tempEntity) {
      viewer.entities.remove(tempEntity);
    }

    // 仅在有点数足够时添加新多边形
    if (points.length >= 2) {
      try {
        const polygonEntity = viewer.entities.add({
          id: TEMP_POLYGON_ID,
          polygon: {
            hierarchy: points,
            material: Cesium.Color.BLUE.withAlpha(0.3),
            outline: true,
            outlineColor: Cesium.Color.WHITE,
            height: 0.1, // 略微抬高以避免被底图完全遮挡
          },
        });
        debugEntities.push(polygonEntity);
      } catch (error) {
        console.error("Failed to add temporary polygon:", error);
      }
    }
  }

  // 创建开挖几何体
  function createExcavationGeometry(positions, depth) {
    const hierarchy = new Cesium.PolygonHierarchy(positions);

    // 底部多边形（略微抬高以适应影像底图）
    return new Cesium.GeometryInstance({
      geometry: new Cesium.PolygonGeometry({
        polygonHierarchy: hierarchy,
        height: 0.1, // 抬高 0.1 米避免被底图遮挡
        extrudedHeight: -depth + 0.1, // 向下开挖
        vertexFormat: Cesium.MaterialAppearance.VERTEX_FORMAT,
      }),
    });
  }

  // 创建开挖材质
  function createExcavationMaterial(groundImage, wallImage, depth) {
    return new Cesium.Material({
      fabric: {
        type: "Excavation",
        uniforms: {
          groundTexture: groundImage,
          wallTexture: wallImage,
          time: 0,
          depth: depth,
        },
        source: `
          uniform sampler2D groundTexture;
          uniform sampler2D wallTexture;
          uniform float time;
          uniform float depth;

          czm_material czm_getMaterial(czm_materialInput materialInput) {
            czm_material material = czm_getDefaultMaterial(materialInput);

            // 计算深度比例（用于侧壁纹理）
            float heightRatio = materialInput.height / depth;
            vec2 st = materialInput.st;

            // 根据法线区分地面和侧壁
            vec3 normal = normalize(materialInput.normalEC);
            float isGround = step(0.9, abs(normal.z));

            vec4 groundColor = texture2D(groundTexture, st);
            vec4 wallColor = texture2D(wallTexture, vec2(st.x, heightRatio));

            // 混合颜色
            material.diffuse = mix(wallColor.rgb, groundColor.rgb, isGround);

            // 动态效果
            float pulse = sin(time) * 0.1 + 0.9;
            material.diffuse *= pulse;

            // 设置透明度
            material.alpha = 0.9;

            return material;
          }
        `,
      },
    });
  }

  // 更新深度（动态调整）
  const updateDepth = (newDepth) => {
    if (points.length >= MIN_POINTS) {
      createExcavation(points, newDepth);
    }
  };

  return { clear, updateDepth };
};
