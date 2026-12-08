<template>
  <a-card title="内涝风险预测" class="prediction-card">
    <a-row>
      <a-col :span="8">
        <a-form :model="formState" layout="vertical">
          <a-form-item label="降雨量 (mm)">
            <a-input-number v-model:value="formState.rainfall" :min="0" :max="200" step="1" />
          </a-form-item>
          <a-form-item>
            <a-button type="primary" @click="predictFlood" :loading="loading">
              预测风险
            </a-button>
          </a-form-item>
        </a-form>
      </a-col>
      <a-col :span="16">
        <a-card v-if="predictionResult" title="预测结果" :bordered="false">
          <a-descriptions bordered>
            <a-descriptions-item label="风险评分">
              {{ predictionResult.risk_score }}
            </a-descriptions-item>
            <a-descriptions-item label="风险等级">
              <a-tag :color="getRiskColor(predictionResult.risk_level)">
                {{ predictionResult.risk_level }}
              </a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="预计淹没面积">
              {{ predictionResult.estimated_flood_area }} m²
            </a-descriptions-item>
          </a-descriptions>
          
          <a-divider />
          
          <a-card title="应对建议">
            <a-list>
              <a-list-item v-for="(suggestion, index) in predictionResult.suggestions" :key="index">
                <a-icon type="check-circle" /> {{ suggestion }}
              </a-list-item>
            </a-list>
          </a-card>
        </a-card>
        <a-empty v-else description="请输入降雨量进行预测" />
      </a-col>
    </a-row>
  </a-card>
</template>

<script>
import { ref } from 'vue'
import axios from 'axios'

export default {
  name: 'Prediction',
  setup() {
    const formState = ref({
      rainfall: 50
    })
    const loading = ref(false)
    const predictionResult = ref(null)

    const predictFlood = async () => {
      try {
        loading.value = true
        const response = await axios.post('/api/agent/predict/flood', {
          rainfall: formState.value.rainfall
        })
        if (response.data.success) {
          predictionResult.value = response.data.data
        }
      } catch (error) {
        console.error('预测内涝失败:', error)
      } finally {
        loading.value = false
      }
    }

    const getRiskColor = (level) => {
      const colorMap = {
        '低风险': 'green',
        '中等风险': 'orange',
        '高风险': 'red',
        '极高风险': 'purple'
      }
      return colorMap[level] || 'blue'
    }

    return {
      formState,
      loading,
      predictionResult,
      predictFlood,
      getRiskColor
    }
  }
}
</script>

<style scoped>
.prediction-card {
  margin: 0 auto;
  max-width: 1200px;
}
</style>