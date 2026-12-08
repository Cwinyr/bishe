/*
 * @Description: 封装常用的cesium场景效果
 * @Author: Daniel
 * @version:
 * @Date: 2023-12-18 15:03:28
 * @LastEditors: your name
 * @LastEditTime: 2024-04-25 17:03:36
 */
import * as Cesium from "cesium";
import { skyBoxData } from "@/config/config.js";
import SkyBoxOnGround from "@/cesiumTools/skyBoxRepair.js";
import { TencentImageryProvider } from "./mapPlugin";
import createMaterial from "./definedMaterial/polylineGlow.js";
import createPolylinFlow from "./definedMaterial/polyineFlow.js";
import data from "@/shader";

const { borderScanfs, ModelFs, buildsFs } = data;
// 初始化地图场景
export const initViewer = (container) => {
  // 初始化cesium地图对象viewer
  const viewer = new Cesium.Viewer(container, {
    timeline: false, // 是否显示时间线控件
    animation: false, // 是否显示动画控件
    baseLayerPicker: false, // 避免token
    infoBox: false, // 是否显示点击要素之后显示的信息
    selectionIndicator: false, //选中元素显示,默认true
    skyAtmosphere: false, //关闭地球光环
    homeButton: false,
    fullscreenButton: false,
    geocoder: false,
    sceneModePicker: false,
    shouldAnimate: true,
    navigationHelpButton: false,
    // 指定上下文
    contextOptions: {
      // 支持使用老版本webgl进行着色器编写
      requestWebgl1: true,
      // 开启纹理采样异性过滤，不开的话，视角越倾斜，越模糊
      allowTextureFilterAnisotropic: true,
      webgl: {
        alpha: false,
        depth: true,
        stencil: false,
        antialias: true,
        powerPreference: "high-performance",
        premultipliedAlpha: true,
        preserveDrawingBuffer: false,
        failIfMajorPerformanceCaveat: false,
      },
    },

    // 使用Cesium World Terrain（真实地形起伏）
    terrainProvider: new Cesium.CesiumTerrainProvider({
      url: Cesium.IonResource.fromAssetId(1),
      requestWaterMask: false,
      requestVertexNormals: false
    }),

    // 可选：设置影像图层（如果不需要腾讯地图，可以使用默认或 OSM）
    // imageryProvider: new Cesium.OpenStreetMapImageryProvider({
    //   url: "https://a.tile.openstreetmap.org/",
    // }),

  });

  // 移除默认的 Bing Maps 影像层
  viewer.imageryLayers.remove(viewer.imageryLayers.get(0));

  // 使用高德卫星影像（国内稳定）
  const gdtImagery = new Cesium.UrlTemplateImageryProvider({
    url: 'https://webst02.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
    minimumLevel: 3,
    maximumLevel: 18
  });
  viewer.imageryLayers.addImageryProvider(gdtImagery);

  return viewer;




};

// 设置地图场景
export const setScene = (viewer) => {
  //隐藏太阳
  viewer.scene.sun.show = false;
  //隐藏月亮
  viewer.scene.moon.show = false;
  viewer.scene.globe.enableLighting = true; // 开启全球光照
  // viewer.scene.globe.depthTestAgainstTerrain = true;
  // 泛光设置
  const bloom = viewer.scene.postProcessStages.bloom;
  bloom.enabled = false;

  // 亮度设置
  var stages = viewer.scene.postProcessStages;
  viewer.postProcessStages.fxaa.enabled = true;
  viewer.scene.brightness =
    viewer.scene.brightness ||
    stages.add(Cesium.PostProcessStageLibrary.createBrightnessStage());
  viewer.scene.brightness.enabled = true;
  viewer.scene.brightness.uniforms.brightness = 1.2;
  viewer.scene.globe.depthTestAgainstTerrain = false; // 改为false，避免碰撞检测
  viewer._cesiumWidget._creditContainer.style.display = "none";

  viewer.shadows = true; //开启阴影效果
  viewer.shadowMap.darkness = 0.8; //阴影透明度--越大越透明
  //去cesium logo水印 或 css
  viewer.cesiumWidget.creditContainer.style.display = "none"; //去cesium logo水印
  
  // ⚠️ 确保相机控制不被禁用
  const controller = viewer.scene.screenSpaceCameraController;
  if (!controller.enableRotate) {
    controller.enableRotate = true;
    controller.enableZoom = true;
    controller.enableTilt = true;
    controller.enableLook = true;
    controller.enableTranslate = true;
    controller.enableInputs = true;
  }
};

// 3dtiles模型加载
export const setTileset = (viewer, url, loadCb) => {
  // 添加白膜
  const tileset = viewer.scene.primitives.add(
    new Cesium.Cesium3DTileset({
      url,
      debugWireframe: true,
      enableDebugWireframe: true,
    })
  );
  // 3dtiles加载完成的回调
  tileset.readyPromise.then(() => {
    tileset.style = new Cesium.Cesium3DTileStyle({
      color: {
        conditions: [["true", "color('rgba(36, 172, 242,0.9)',1)"]],
      },
    });
    // 默认飞行到3dtiles的包围盒处
    const boundingSphere = tileset.boundingSphere;
    viewer.camera.flyToBoundingSphere(boundingSphere, {
      duration: 2,
      maximumHeight: 1000,
    });
    loadCb(tileset);
  });
};

export const load3DTiles = async (viewer, urls, cb) => {
  // 创建加载 Promise 数组
  const promises = urls.map((item) => {
    const { url, type } = item;
    let debugWireframe = type === "wireframe";
    let enableDebugWireframe = type === "wireframe";
    const tileset = viewer.scene.primitives.add(
      new Cesium.Cesium3DTileset({
        url,
        debugWireframe,
        enableDebugWireframe,
      })
    );
    return tileset.readyPromise;
  });

  // 等待所有 tileset 加载完成
  const tilesets = await Promise.all(promises);
  console.log("Loaded tilesets:", tilesets);

  // 为每个 tileset 设置类型并调整高度
  tilesets.forEach((tileset, index) => {
    tileset.type = urls[index].type;

    // 调整模型高度贴近地面
    const boundingSphere = tileset.boundingSphere;
    const cartographic = Cesium.Cartographic.fromCartesian(
      boundingSphere.center
    );
    const surface = Cesium.Cartesian3.fromRadians(
      cartographic.longitude,
      cartographic.latitude,
      0.0 // 地面高度
    );

    // 计算平移向量，使模型底部贴近地面
    const offset = Cesium.Cartesian3.fromRadians(
      cartographic.longitude,
      cartographic.latitude,
      65.0 // 默认偏移为 0，确保贴地
    );
    const translation = Cesium.Cartesian3.subtract(
      offset,
      surface,
      new Cesium.Cartesian3()
    );
    tileset.modelMatrix = Cesium.Matrix4.fromTranslation(translation);

    // 设置局部坐标系（可选，若不需要缩放可省略）
    const m = Cesium.Transforms.eastNorthUpToFixedFrame(surface);
    tileset._root.transform = m;
  });

  // 飞向第一个模型的包围球
  const boundingSphere = tilesets[0].boundingSphere;
  viewer.camera.flyToBoundingSphere(boundingSphere, {
    duration: 2,
    maximumHeight: 1000,
  });

  // 执行回调函数
  if (typeof cb === "function") {
    cb(tilesets);
  }
};
// export const load3DTiles = async (viewer, urls, cb) => {
//   const promises = urls.map((item) => {
//     const { url, type } = item;
//     let debugWireframe = type === "wireframe";
//     let enableDebugWireframe = type === "wireframe";
//     const tileset = viewer.scene.primitives.add(
//       new Cesium.Cesium3DTileset({
//         url,
//         debugWireframe,
//         enableDebugWireframe,
//       })
//     );
//     return tileset.readyPromise;
//   });
//   const tilesets = await Promise.all(promises);
//   console.log(tilesets);
//   tilesets.forEach((tileset, index) => {
//     tileset.type = urls[index].type;
//   });
//   const boundingSphere = tilesets[0].boundingSphere;
//   viewer.camera.flyToBoundingSphere(boundingSphere, {
//     duration: 2,
//     maximumHeight: 1000,
//   });
//   if (typeof cb === "function") {
//     cb(tilesets);
//   }
// };

// 更换天空盒
// 思考，近地天空盒，远地天空盒的切换
// 2.如何在有大气层的情况下设置天空盒
export const changeSky = (viewer, key) => {
  // 天空盒配置
  const skyBoxOpts = skyBoxData();
  const target = skyBoxOpts.find((item) => item.key === key);
  if (target) {
    console.log(target);
    // sources是在config.js中构造的
    const { sources } = target;
    // 解决天空盒歪了的问题，通过修改cesium的源码实现
    viewer.scene.skyBox = new SkyBoxOnGround({
      sources: sources,
    });
  }
};

// 处理模型特效
export const changeCityEffect = (tile, params) => {
  const { fragmentShader, vetrixShader } = params;
  if (fragmentShader === null) {
    tile.customShader = null;
    return;
  }
  // customShader是一个用来自定义着色器的api
  // uniforms就是从外部传入的参数
  // varyings就是顶点传入片元的参数
  tile.customShader = new Cesium.CustomShader({
    uniforms: {
      // u_NightTexture是夜景贴图
      u_NightTexture: {
        value: new Cesium.TextureUniform({
          url: "/src/assets/wall.png",
        }),
        type: Cesium.UniformType.SAMPLER_2D,
      },
      u_MaxHeight: {
        value: 320.0,
        type: Cesium.UniformType.FLOAT,
      },
      u_BaseHeight: {
        value: 380.0,
        type: Cesium.UniformType.FLOAT,
      },
      u_LightWidth: {
        value: 0.8,
        type: Cesium.UniformType.FLOAT,
      },
      u_envTexture: {
        value: new Cesium.TextureUniform({
          url: "/src/assets/pic.jpg",
        }),
        type: Cesium.UniformType.SAMPLER_2D,
      },
      u_envRate: {
        value: 0.5,
        type: Cesium.UniformType.FLOAT,
      },
    },
    // 传入法线信息
    varyings: {
      v_normalMC: Cesium.VaryingType.VEC3,
    },
    vertexShaderText: vetrixShader,
    fragmentShaderText: fragmentShader,
  });
};

let roadPrimitive;
export const changeRoad = async (viewer, options) => {
  removeRoad(viewer);
  const { dataSource, color, value } = options;
  const dataS = await Cesium.GeoJsonDataSource.load(dataSource);
  const entities = dataS.entities.values;

  let appearance;
  let width = 0;
  if (value === "bink") {
    appearance = createMaterial();
    width = 10;
  } else if (value === "flow") {
    appearance = createPolylinFlow();
    width = 5;
  } else {
    return;
  }

  // appearance = new Cesium.PolylineMaterialAppearance({
  //   material: new Cesium.Material.fromType("Color", {
  //     color: new Cesium.Color.fromCssColorString(color),
  //   }),
  // });
  // }

  const instances = [];
  entities.forEach((entity) => {
    const instance = new Cesium.GeometryInstance({
      geometry: new Cesium.PolylineGeometry({
        positions: entity.polyline.positions.getValue(),
        width: width,
      }),
    });
    instances.push(instance);
  });
  roadPrimitive = viewer.scene.primitives.add(
    new Cesium.Primitive({
      geometryInstances: instances,
      appearance: appearance,
      // new Cesium.PolylineMaterialAppearance({
      //   material: new Cesium.Material({
      //     fabric: {
      //       type: "PolylineGlow",
      //       uniforms: {
      //         color: new Cesium.Color.fromCssColorString(color),
      //         glowPower: 0.8,
      //         taperPower: 0.8,
      //       },
      //     },
      //   }),
      // }),
    })
  );
};

const removeRoad = (viewer) => {
  roadPrimitive && viewer.scene.primitives.remove(roadPrimitive);
  roadPrimitive = null;
};

let currenClimate;
let currentClimateStage = null;

// 创建天气效果，支持动态参数
export const changeClimate = (viewer, data, rainParams = {}) => {
  removeClimate(viewer);
  const { label, fs } = data;
  if (fs) {
    currenClimate = label;
    
    // 默认参数
    const defaultParams = {
      intensity: 1.0,
      speed: 1.5,
      density: 1.0
    };
    const params = { ...defaultParams, ...rainParams };

    currentClimateStage = new Cesium.PostProcessStage({
      name: label,
      fragmentShader: fs,
      uniforms: {
        near: 1,
        far: 20000,
        u_rainIntensity: params.intensity,
        u_rainSpeed: params.speed,
        u_rainDensity: params.density
      },
    });

    viewer.scene.postProcessStages.add(currentClimateStage);
  }
};

// 动态更新雨水参数
export const updateClimateParams = (viewer, rainParams) => {
  if (!currentClimateStage) return;
  const uniforms = currentClimateStage.uniforms;
  if (rainParams.intensity !== undefined) {
    uniforms.u_rainIntensity = rainParams.intensity;
  }
  if (rainParams.speed !== undefined) {
    uniforms.u_rainSpeed = rainParams.speed;
  }
  if (rainParams.density !== undefined) {
    uniforms.u_rainDensity = rainParams.density;
  }
};

export const removeClimate = (viewer) => {
  console.log(viewer.scene.postProcessStages);
  const targetClimate =
    viewer.scene.postProcessStages.getStageByName(currenClimate);
  targetClimate && viewer.scene.postProcessStages.remove(targetClimate);
  currenClimate = null;
  currentClimateStage = null;
};

export const scanShader = (tile) => {
  const radius = tile.boundingSphere.radius;
  tile.customShader = new Cesium.CustomShader({
    fragmentShaderText: borderScanfs.fs,
    vertexShaderText: borderScanfs.vs,
    uniforms: {
      u_scanWidth: {
        value: 100,
        type: Cesium.UniformType.FLOAT,
      },
      u_isScan: {
        value: false,
        type: Cesium.UniformType.BOOL,
      },
      u_min: {
        value: -radius / 4,
        type: Cesium.UniformType.FLOAT,
      },
      u_max: {
        value: radius / 4,
        type: Cesium.UniformType.FLOAT,
      },
    },
  });
};

export const flyToTile = (viewer, titile) => {
  const boundingSphere = titile.boundingSphere;
  viewer.camera.flyToBoundingSphere(boundingSphere);
};

export const handeleModelShader = (tile) => {
  tile.customShader = new Cesium.CustomShader({
    fragmentShaderText: buildsFs, // 使用buildsFs着色器代码
    vertexShaderText: ModelFs.vs, // 保留原有顶点着色器
    uniforms: {
      u_snowAlpha: {
        // 积雪程度
        value: 0,
        type: Cesium.UniformType.FLOAT,
      },
      u_rainAlpha: {
        // 雨水程度
        value: 0,
        type: Cesium.UniformType.FLOAT,
      },
    },
    varyings: {
      v_normalMC: Cesium.VaryingType.VEC3,
    },
  });
};

// sceneManager.js
export function loadWMSLayer(viewer, url, layerName, options = {}) {
  try {
    const provider = new Cesium.WebMapServiceImageryProvider({
      url,
      layers: layerName,
      parameters: {
        service: "WMS",
        version: options.version || "1.1.0",
        transparent: options.transparent ?? true,
        format: options.format || "image/png",
        srs: options.srs || "EPSG:4326",
      },
      enablePickFeatures: false,
      credit: new Cesium.Credit("GeoServer WMS Layer"),
    });

    const layer = viewer.imageryLayers.addImageryProvider(provider); // Use addImageryProvider for consistency
    return layer;
  } catch (error) {
    console.error("创建WMS图层失败:", error);
    return null;
  }
}
