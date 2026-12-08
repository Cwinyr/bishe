import { createApp } from "vue";
import "./style.css";
// 引入封装好的cesium地图插件
import cesiumView from "./plugins/cesiumView";
import App from "./App.vue";
import router from "./router";
import Antd from "ant-design-vue";
import "ant-design-vue/dist/antd.css";
import "echarts-gl";

import vue3SeamlessScroll from "vue3-seamless-scroll";
const app = createApp(App);
app.use(router).use(vue3SeamlessScroll).use(Antd).use(cesiumView).mount("#app");

// import { createApp } from "vue";
// import App from "./App.vue";

// createApp(App).mount("#app");
