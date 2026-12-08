import * as Cesium from "cesium";
import {
  initViewer,
  setScene,
  scanShader,
  load3DTiles,
  handeleModelShader,
  // loadWMSLayer,
} from "@/cesiumTools/sceneManager.js";
import { setTileset } from "../cesiumTools/sceneManager";

// vue的插件: 导出一个对象
// 1. 在该对象必须包含一个install方法
// 2. 当执行app.use(插件对象)时, 会自动执行
export default {
  install(app) {
    //初始化cesium实例

    Cesium.Ion.defaultAccessToken =
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiIwYWM2ZjI2Ni0yYmI0LTQ2YTItYWUzMi04MThlYzIwMTY1YWIiLCJpZCI6MjA3Mzg3LCJpYXQiOjE3MTI1OTA0OTF9.FM91MxgZBobmGoia-K1WBCd09-qfWf1_yC_wJFYXjBY";

    // 创建地图容器 <div id="map" style="width: 100%; height:100%">
    const container = document.createElement("div");
    container.id = "cesiumContainer";

    document.body.appendChild(container);
    // 初始化cesium地图对象viewer
    const viewer = initViewer("cesiumContainer");
    setScene(viewer);

    // viewer.terrainProvider = Cesium.CesiumTerrainProvider.fromIonAssetId(1, {
    //   requestVertexNormals: true, // 法线，光照更自然
    //   requestWaterMask: true,     // 海洋湖泊有水面效果
    // });

    const urls = [
      // {
      //   url: "http://localhost:8888/model/shanghai/tileset.json",
      //   type: "simple",
      // },
      // {
      //   url: "http://localhost:8888/model/shanghai/tileset.json",
      //   type: "wireframe",
      // },


      // {
      //   url: "http://localhost:8888/model/mianchi/tileset.json",
      //   type: "model",
      // },


      {
        url: "http://localhost:8888/model/kd/tileset.json" ,
        type: "model",
      },

      // {
      //   url: "http://localhost:8888/3dtiles/dian.json",
      //   type: "model",
      // },


      // {
      //   url: "http://localhost:8888/3dtiles/2.json",
      //   type: "pipeline",
      // },
    ];

    // setTileset(viewer, urls, (tiles) => {
    //   const tile = tiles.find((item) => item.type == "wireframe");
    //   handeleModelShader(tileModel);
    //   scanShader(tile);
    //   // app.provide("$viewer_tile", { viewer, tiles });
    // });

    load3DTiles(viewer, urls, (tiles) => {
      // const tile = tiles.find((item) => item.type == "model");
      // const tileModel = tiles.find((item) => item.type == "model");
      // handeleModelShader(tileModel);
      // scanShader(tile);
      // loadWMSLayer(viewer, "/geoserver/ne/wms", "ne:Polyline2", {
      //   version: "1.1.0",
      //   srs: "EPSG:4326",
      // }).then((layer) => {
      //   if (layer) {
      //     viewer.imageryLayers.raiseToTop(layer);
      //     viewer.scene.requestRender();
      //   }
      // });

      app.provide("$viewer_tile", { viewer, tiles });
    });
    // setTileset(
    //   viewer,
    //   "http://localhost:8888/model/shanghai/tileset.json",
    //   (tile) => {
    //     app.provide("$viewer_tile", { viewer, tile });
    //   }
    // );
  },
};
