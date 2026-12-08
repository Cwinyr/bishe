<template>
  <panel
    :panelStyle="{
      width: '500px',
      pointerEvents: 'all',
      backgroundColor: 'rgba(0,0,0,.2)',
      color: '#fff',
      position: 'absolute',
      top: '30px',
      left: '30px',
    }"
  >
    <template #head>
      <span>地图场景配置</span>
    </template>
    <template #content>
      <div style="padding: 20px">
        <div class="divider">
          <span style="display: inline-block; width: 100px">全局特效</span>
        </div>
        <hr />
        <div class="skySwitch">
          <span style="display: inline-block; width: 100px">天空切换:</span>
          <div v-for="(item, index) in skyBoxOpts" class="skyitems">
            <img
              :src="item.pic"
              alt=""
              class="imgStyle"
              @click="changeSky(viewer, item.key)"
            />
            <span>{{ item.title }}</span>
          </div>
        </div>

        <!-- <a-radio-group
          @change="changeEffect"
          v-model:value="currentEffect"
          name="radioGroup"
          style="color: #fff"
        >
          <a-radio v-for="item in sceneOptions" :value="item.value">{{
            item.label
          }}</a-radio>
        </a-radio-group> -->
        <div class="modelSwith">
          <!-- <span style="display: inline-block; width: 130px">模型特效切换:</span> -->
          <div style="display: flex; flex-direction: column; gap: 8px">
            <!-- 第一行：单选框组 -->
            <a-radio-group
              @change="changeEffect"
              v-model:value="currentEffect"
              name="radioGroup"
            ></a-radio-group>

            <!-- 第二行：混合程度 -->
            <div style="display: flex; align-items: center">
              <!-- <span style="display: inline-block; width: 70px">混合程度:</span> -->
              <!-- <span style="display: inline-block; width: 100px">
                <a-slider
                  v-model:value="mixtrue"
                  :min="0"
                  :max="320"
                  :step="1"
                />
              </span> -->
              <!-- <a-input-number
                v-model:value="mixtrue"
                :min="0"
                :max="320"
                style="margin-left: 3px; width: 80px"
              /> -->
            </div>

            <!-- 第三行：线框扫描复选框 -->
            <!-- <a-checkbox v-model:checked="isScanFrame">
              是否开启线框扫描
            </a-checkbox> -->
          </div>
        </div>
        <div class="modelSwith">
          <!-- <span style="display: inline-block; width: 100px">管线流向:</span>
          <a-radio-group
            @change="changeRoad"
            v-model:value="currentRoad"
            name="radioGroup"
          >
            <a-radio v-for="item in roadOptions" :value="item.value">{{
              item.label
            }}</a-radio>
          </a-radio-group> -->
        </div>
        <div class="modelSwith" style="margin-top: 10px">
          <span style="display: inline-block; width: 100px">天气效果:</span>
          <a-radio-group v-model:value="currentClimate" name="radioGroup">
            <a-radio v-for="item in climateOptions" :value="item.value">{{
              item.label
            }}</a-radio>
          </a-radio-group>
        </div>
        <div
          class="modelSwitch"
          style="margin-top: 10px; display: flex; align-items: center"
        >
          <span style="display: inline-block; width: 100px">积雪程度:</span>
          <span style="display: inline-block; width: 200px"
            ><a-slider v-model:value="snowRate" :min="0" :max="1" :step="0.01"
          /></span>
          <a-input-number
            v-model:value="snowRate"
            :min="0"
            :max="1"
            style="margin-left: 16px"
          />
        </div>
        <div
          class="modelSwitch"
          style="margin-top: 10px; display: flex; align-items: center"
        >
          <span style="display: inline-block; width: 100px">雨水涟漪:</span>
          <span style="display: inline-block; width: 200px"
            ><a-slider v-model:value="rainRate" :min="0" :max="1" :step="0.01"
          /></span>
          <a-input-number
            v-model:value="rainRate"
            :min="0"
            :max="1"
            style="margin-left: 16px"
          />
        </div>

        <a-button @click="flyToModel">跳转到模型</a-button>
      </div>
    </template>
  </panel>
</template>
<script setup>
import { ref, inject, watch } from "vue";
// import * as Cesium from "cesium";
import {
  changeSky,
  changeCityEffect,
  changeRoad,
  changeClimate,
  flyToTile,
} from "@/cesiumTools/sceneManager.js";
import panel from "@/components/panel.vue";

import {
  skyBoxData,
  sceneOptions,
  roadOptions,
  climateOptions,
} from "@/config/config.js";

// 获取viewer
const { viewer, tiles } = inject("$viewer_tile");

// 天空盒配置
const skyBoxOpts = skyBoxData();

// 当前的模型特效
const currentEffect = ref(null);
const isScanFrame = ref(false);
// const currentRoad = ref("无效果");
const snowRate = ref(0);
const rainRate = ref(0);

watch(snowRate, (val) => {
  const targetTile = tiles.find((item) => item.type === "model");
  if (targetTile && targetTile.customShader) {
    targetTile.customShader.uniforms.u_snowAlpha.value = val; // 注意变量名改为u_snowAlpha
  }
});

watch(rainRate, (val) => {
  const targetTile = tiles.find((item) => item.type === "model");
  if (targetTile && targetTile.customShader) {
    targetTile.customShader.uniforms.u_rainAlpha.value = val; // 注意变量名改为u_rainAlpha
  }
});

// watch(snowRate, (val) => {
//   const targetTile = tiles.find((item) => item.type === "model");
//   targetTile.customShader.uniforms.u_snowRate.value = val;
// });
// watch(rainRate, (val) => {
//   const targetTile = tiles.find((item) => item.type === "model");
//   targetTile.customShader.uniforms.u_rainRate.value = val;
// });
watch(isScanFrame, (val) => {
  const targetTile = tiles.find((item) => item.type === "wireframe");
  if (targetTile) {
    targetTile.customShader.uniforms.u_isScan.value = val;
  }
});

const changeEffect = (e) => {
  console.log(e);
  const target = sceneOptions.find((item) => item.value === e.target.value);
  if (target) {
    const targetTile = tiles.find((item) => item.type === "simple");
    // changeCityEffect(tile, target);
    changeCityEffect(targetTile, target);
  }
};
const currentClimate = ref(null);
const currentRoad = ref(null);
watch(currentRoad, (val) => {
  const target = roadOptions.find((item) => item.value === val);
  target && changeRoad(viewer, target);
});

const flyToModel = () => {
  const targetTile = tiles.find((item) => item.type === "model");
  flyToTile(viewer, targetTile);
};
watch(currentClimate, (val) => {
  const target = climateOptions.find((item) => item.value === val);
  target && changeClimate(viewer, target);
});
</script>

<style lang="scss">
.sceneManger {
  width: 25%;
  position: absolute;
  top: 4%;
  left: 4%;
  z-index: 999;
}

.skySwitch,
.modelSwith {
  display: flex;
  margin-bottom: 10px;
  align-items: center;
}

.skyitems {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-right: 10px;

  > img {
    &:hover {
      box-shadow: 0 10px 10px -10px rgba(0, 0, 0, 0.5);
      -webkit-transform: scale(1.1);
      transform: scale(1.1);
    }
  }
}

.imgStyle {
  width: 40px;
  height: 40px;
}

.sliderArea {
  display: flex;
  align-items: center;

  .slider {
    width: 100px;
  }
}

.divider {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
