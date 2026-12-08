<template>
  <div class="ui_wrapper">
    <div class="mainWrapper">
      <div class="headerWrapper">
        <Header />
      </div>
      <div class="routerWrapper">
        <router-view />
      </div>
      <div class="footerWrapper">
        <div class="footer">
          <Menu />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import Header from "./components/Header.vue";
import Menu from "./components/Menu.vue";
</script>
<style lang="scss">
#app {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  position: absolute;
  z-index: 2;
  pointer-events: none;
}

#cesiumContainer {
  width: 100%;
  height: 100%;
  pointer-events: all;
  z-index: 1;
}

#ui {
  position: absolute;
  left: 0;
  height: 0;
  user-select: all;
  pointer-events: all;
  width: 100%;
  height: 100%;
  background: transparent;
}

.ui_wrapper {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

.cesiumWrapper {
  width: 100vw;
  height: 100vh;
}

.mainWrapper {
  width: 100vw;
  height: 100vh;
  position: absolute;
  left: 0;
  top: 0;
  display: flex;
  flex-direction: column;
  background: transparent;
  overflow: hidden;
  z-index: 150;
  /* 子区域用 z-index 分层：Header/Footer 始终在最上，router 内容在下，保证页面跳转和 flood 全屏布局都不影响标题/底栏 */
  .headerWrapper {
    width: 100%;
    height: 120px;
    flex-shrink: 0;
    position: relative;
    z-index: 200;
    overflow: hidden;
  }

  .routerWrapper {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    position: relative;
    z-index: 150;
  }

  .footerWrapper {
    width: 100%;
    height: 100px;
    flex-shrink: 0;
    position: relative;
    z-index: 200;
    background: linear-gradient(
      0deg,
      #000f1f 0%,
      #000f1f 0.2%,
      rgba(0, 15, 31, 0.1) 100%
    );
    background-blend-mode: normal;
    // pointer-events: none;
    overflow: hidden;
  }

  .footer {
    width: 4522px;
    position: absolute;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    height: 33px;
    background: transparent;
    background-image: url(/src/assets/bigscreenAssets/底部样式.png);
    background-size: 100% 100%;
    display: flex;
    justify-content: center;
  }
}

#components-layout-demo-top-side-2 .logo {
  float: left;
  width: 120px;
  height: 31px;
  margin: 16px 24px 16px 0;
  background: rgba(255, 255, 255, 0.3);
}

.ant-row-rtl #components-layout-demo-top-side-2 .logo {
  float: right;
  margin: 16px 0 16px 24px;
}

.site-layout-background {
  background: #fff;
}

.ant-layout {
  height: 100%;
  position: relative;
}

.ant-layout-header {
  display: flex;
}

.logo {
  color: #fff;
  font-size: 24px;
  max-width: 200px;
  margin-right: 10px;
}

.content {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 4;
  pointer-events: all;
}
</style>

<!-- <template>
  <div id="cesiumContainer"></div>
</template>

<script setup>
import * as Cesium from "cesium";
import { onMounted, ref, onUnmounted, createSSRApp } from "vue";
import { loadModel } from "./tool/load";
// import { reactive } from "vue";
import { getCurrentInstance } from "vue";
import { TencentImageryProvider } from "./cesiumTools/mapPlugin";

const { appContext } = getCurrentInstance();

// const global = appContext.config.globalProperties;

// const data = reactive({
//   arr: [],
// });

let viewer;
Cesium.Ion.defaultAccessToken =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiIwYWM2ZjI2Ni0yYmI0LTQ2YTItYWUzMi04MThlYzIwMTY1YWIiLCJpZCI6MjA3Mzg3LCJpYXQiOjE3MTI1OTA0OTF9.FM91MxgZBobmGoia-K1WBCd09-qfWf1_yC_wJFYXjBY";

// const viewer = ref(null);
onMounted(() => {
  viewer = new Cesium.Viewer("cesiumContainer", {
    imageryProvider: new TencentImageryProvider({
      style: 4,
      crs: "WGS84",
    }),
    // imageryProvider: new Cesium.UrlTemplateImageryProvider({
    //   url: "http://mt1.goole.com/vt/lyrs=s&hl=zh-CN&x={x}&y={y}&z={z}$s=Gali",
    // }),
    infoBox: false,
    selectionIndicator: false,
    shouldAnimate: true,
    // shadows: true,
    //搜索框
    geocoder: false,
    //home键
    homeButton: false,
    // 动画控件
    animation: false,
    //全屏按钮
    fullscreenButton: false,
    //场景模式选择器
    sceneModePicker: false,
    //时间轴
    timeline: false,
    //导航提示
    navigationHelpButton: false,
    //地图选择器
    baseLayerPicker: false,
  });

  // const tile = new Cesium.Cesium3DTileset({
  //   url: "http://localhost:8888/model/shanghai/tileset.json",
  // });

  // const tileset = viewer.scene.primitives.add(tile);
  // console.log(tileset);

  // tileset.readyPromise.then(() => {
  //   tileset.style = new Cesium.Cesium3DTileStyle({
  //     color: {
  //       conditions: [
  //         ["Number(${Elevation})>= 100", 'color("red")'],
  //         ["Number(${Elevation})>= 50", 'color("yellow")'],
  //         ["Number(${Elevation})>= 10", 'color("green")'],
  //         ["true", 'color("blue")'],
  //       ],
  //     },
  //   });
  //   const boundingSphere = tile.boundingSphere;
  //   viewer.camera.flyToBoundingSphere(boundingSphere);
  // });

  window.$viewer = viewer;
  loadModel(
    viewer,
    "http://localhost:8888/model/mianchi/tileset.json",
    (tileset) => {
      console.log("模型加载完成");
      viewer.zoomTo(tileset);
    }
  );

  viewer.scene.debugShowFramesPerSecond = true;
});

onUnmounted(() => {
  if (viewer) {
    viewer.destroy();
  }
});
</script>

<style scoped>
#cesiumContainer {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}
.box-card {
  position: absolute;
  z-index: 10;
  top: 20px;
  left: 20px;
}
</style> -->
