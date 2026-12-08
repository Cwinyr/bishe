<template>
  <!-- 洪水淹没分析面板 -->
  <panel
      :panelStyle="{
      width: '320px',
      pointerEvents: 'all',
      backgroundColor: 'rgba(0,0,0,.2)',
      color: '#fff',
      position: 'absolute',
      top: '30px',
      right: '30px',
    }"
  >
    <template #head>
      <span>洪水淹没分析</span>
    </template>
    <template #content>
      <div style="padding: 15px">
        <!-- 洪水模拟控制 -->
        <div class="tool-section">
          <div class="section-title">模拟控制</div>
          <div class="tool-buttons">
            <a-button
                block
                @click="startFloodSimulation"
                class="tool-btn"
                :loading="loading"
            >
              开始模拟
            </a-button>
            <a-button
                block
                @click="clearFloodSimulation"
                class="tool-btn"
            >
              清除效果
            </a-button>
            <a-button
                block
                @click="toggleAnimation"
                class="tool-btn"
            >
              {{ isAnimating ? '暂停动画' : '播放动画' }}
            </a-button>
          </div>
        </div>

        <!-- 洪水参数控制 -->
        <div class="tool-section">
          <div class="section-title">参数设置</div>
          <div class="slider-control">
            <span>水位高度 (米):</span>
            <a-slider
                v-model:value="waterLevel"
                :min="0"
                :max="100"
                :step="0.5"
                @change="updateWaterEffect"
            />
            <span class="value-display">{{ waterLevel }} m</span>
          </div>
          <div class="slider-control">
            <span>水流速度:</span>
            <a-slider
                v-model:value="flowSpeed"
                :min="0"
                :max="2"
                :step="0.1"
                @change="updateWaterEffect"
            />
            <span class="value-display">{{ flowSpeed }}x</span>
          </div>
          <div class="slider-control">
            <span>透明度:</span>
            <a-slider
                v-model:value="waterOpacity"
                :min="0.1"
                :max="1"
                :step="0.05"
                @change="updateWaterEffect"
            />
            <span class="value-display">{{ (waterOpacity * 100).toFixed(0) }}%</span>
          </div>
          <div class="slider-control">
            <span>覆盖范围 (km²):</span>
            <a-slider
                v-model:value="floodArea"
                :min="1"
                :max="50"
                :step="1"
                @change="updateFloodArea"
            />
            <span class="value-display">{{ floodArea }} km²</span>
          </div>
        </div>

        <!-- 洪水颜色设置 -->
        <div class="tool-section">
          <div class="section-title">水体颜色</div>
          <div class="color-controls">
            <div class="color-picker">
              <span>主色:</span>
              <input type="color" v-model="waterColor" @change="updateWaterEffect">
            </div>
            <div class="color-picker">
              <span>高光色:</span>
              <input type="color" v-model="highlightColor" @change="updateWaterEffect">
            </div>
          </div>
        </div>
      </div>
    </template>
  </panel>
</template>

<script setup>
import { ref, inject, onMounted, onUnmounted } from "vue";
import * as Cesium from "cesium";
import panel from "@/components/panel.vue";

const { viewer } = inject("$viewer_tile") || {};

// 洪水参数
const waterLevel = ref(10); // 默认水位10米
const flowSpeed = ref(0.5); // 默认流速0.5
const waterOpacity = ref(0.7); // 默认透明度0.7
const floodArea = ref(10); // 默认覆盖范围10平方公里
const waterColor = ref("#0066cc"); // 默认水体颜色
const highlightColor = ref("#00aaff"); // 默认高光颜色
const loading = ref(false);
const isAnimating = ref(false);

// 洪水图元引用
const floodPrimitive = ref(null);
const floodRectangle = ref(null);
const animationHandler = ref(null);

// 默认洪水范围 (可根据需要调整)
const defaultRectangle = Cesium.Rectangle.fromDegrees(
    94.90, 28.30,
    95.00, 28.40
);

// 启动洪水淹没分析
const startFloodSimulation = () => {
  try {
    // 清除现有效果
    clearFloodSimulation();
    loading.value = true;

    // 计算洪水范围 (基于面积参数)
    const rectangle = calculateFloodArea(floodArea.value);
    floodRectangle.value = rectangle;

    // 创建洪水效果图元
    floodPrimitive.value = viewer.scene.primitives.add(
        new Cesium.Primitive({
          geometryInstances: new Cesium.GeometryInstance({
            geometry: new Cesium.RectangleGeometry({
              rectangle: rectangle,
              height: waterLevel.value,
              vertexFormat: Cesium.EllipsoidSurfaceAppearance.VERTEX_FORMAT
            })
          }),
          appearance: new Cesium.EllipsoidSurfaceAppearance({
            material: createWaterMaterial(),
            translucent: true
          }),
          show: true
        })
    );

    // 添加动画效果
    setupAnimation();

    console.log("Flood simulation started");
    loading.value = false;
  } catch (error) {
    console.error("Failed to start flood simulation:", error);
    loading.value = false;
  }
};

// 创建动态水面材质
const createWaterMaterial = () => {
  return new Cesium.Material({
    fabric: {
      type: 'Water',
      uniforms: {
        baseWaterColor: Cesium.Color.fromCssColorString(waterColor.value).withAlpha(waterOpacity.value),
        blendColor: Cesium.Color.fromCssColorString(highlightColor.value).withAlpha(0.5),
        reflectionTexture: viewer.scene.environmentMap.texture,
        normalMap: getWaterNormalMap(),
        frequency: 1000.0 * flowSpeed.value,
        animationSpeed: 0.1 * flowSpeed.value,
        amplitude: 5.0,
        specularIntensity: 1.0
      }
    }
  });
};

// 获取水法线贴图
const getWaterNormalMap = () => {
  // 使用Cesium内置的水纹理或加载自定义纹理
  return Cesium.Material.WaterImageId;
};

// 更新洪水效果
const updateWaterEffect = () => {
  if (!floodPrimitive.value) return;

  // 更新高度
  const instance = floodPrimitive.value.geometryInstances;
  if (instance && instance.geometry) {
    instance.geometry.height = waterLevel.value;
  }

  // 更新材质
  floodPrimitive.value.appearance.material = createWaterMaterial();
};

// 更新洪水范围
const updateFloodArea = () => {
  if (!floodPrimitive.value) return;

  const rectangle = calculateFloodArea(floodArea.value);
  floodRectangle.value = rectangle;

  const instance = floodPrimitive.value.geometryInstances;
  if (instance && instance.geometry) {
    instance.geometry.rectangle = rectangle;
  }
};

// 计算洪水范围 (基于面积)
const calculateFloodArea = (areaKm2) => {
  // 简单实现 - 保持中心点不变，调整范围大小
  const center = Cesium.Rectangle.center(defaultRectangle);
  const centerCarto = Cesium.Rectangle.toCartographic(center);

  // 计算对应的经度和纬度跨度 (简化计算)
  const earthRadius = 6371; // km
  const latDelta = Math.sqrt(areaKm2) / (2 * earthRadius * Math.PI / 180);
  const lonDelta = latDelta / Math.cos(centerCarto.latitude);

  return Cesium.Rectangle.fromDegrees(
      centerCarto.longitude - lonDelta,
      centerCarto.latitude - latDelta,
      centerCarto.longitude + lonDelta,
      centerCarto.latitude + latDelta
  );
};

// 设置水面动画
const setupAnimation = () => {
  if (animationHandler.value) {
    viewer.clock.onTick.removeEventListener(animationHandler.value);
  }

  let time = 0;
  animationHandler.value = viewer.clock.onTick.addEventListener(() => {
    if (!isAnimating.value || !floodPrimitive.value) return;

    time += 0.01 * flowSpeed.value;
    const material = floodPrimitive.value.appearance.material;

    // 更新材质动画参数
    if (material && material.uniforms) {
      material.uniforms.time = time;
    }
  });
};

// 切换动画状态
const toggleAnimation = () => {
  isAnimating.value = !isAnimating.value;
};

// 清除洪水效果
const clearFloodSimulation = () => {
  if (floodPrimitive.value) {
    viewer.scene.primitives.remove(floodPrimitive.value);
    floodPrimitive.value = null;
  }

  if (animationHandler.value) {
    viewer.clock.onTick.removeEventListener(animationHandler.value);
    animationHandler.value = null;
  }

  isAnimating.value = false;
  console.log("Flood simulation cleared");
};

// 组件卸载时清理
onUnmounted(() => {
  clearFloodSimulation();
});
</script>

<style lang="scss" scoped>
.tool-section {
  margin-bottom: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 12px;

  &:last-child {
    border-bottom: none;
  }
}

.section-title {
  color: rgba(255, 255, 255, 0.85);
  font-size: 14px;
  margin-bottom: 10px;
  font-weight: 500;
  display: flex;
  align-items: center;

  &::before {
    content: "";
    display: inline-block;
    width: 3px;
    height: 14px;
    background: #1890ff;
    margin-right: 8px;
  }
}

.tool-buttons {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin-bottom: 12px;

  .ant-btn {
    height: 32px;
    padding: 0 8px;
  }
}

.tool-btn {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #fff;
  text-align: center;

  &:hover {
    background: rgba(24, 144, 255, 0.5);
    border-color: #1890ff;
  }
}

.slider-control {
  margin-top: 15px;

  span {
    display: block;
    margin-bottom: 5px;
    color: rgba(255, 255, 255, 0.7);
    font-size: 13px;
  }

  .ant-slider {
    margin: 5px 0 10px;
  }

  .value-display {
    display: inline-block;
    float: right;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.6);
  }
}

.color-controls {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.color-picker {
  display: flex;
  align-items: center;

  span {
    margin-right: 8px;
    font-size: 13px;
    color: rgba(255, 255, 255, 0.7);
  }

  input[type="color"] {
    width: 30px;
    height: 30px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 4px;
    cursor: pointer;
    background: transparent;
  }
}
</style>