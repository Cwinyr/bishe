<template>
  <a-card title="智能管网分析Agent" class="home-card">
    <a-row :gutter="[16, 16]">
      <a-col :span="8">
        <a-statistic title="管网节点数" :value="stats.total_nodes"></a-statistic>
      </a-col>
      <a-col :span="8">
        <a-statistic title="管道总长度" :value="stats.total_length" suffix="m"></a-statistic>
      </a-col>
      <a-col :span="8">
        <a-statistic title="分析建议数" :value="stats.suggestions"></a-statistic>
      </a-col>
    </a-row>
    
    <a-divider />
    
    <a-row :gutter="[16, 16]">
      <a-col :span="12">
        <a-card title="系统功能">
          <a-list>
            <a-list-item>
              <router-link to="/analysis">
                管网数据分析
              </router-link>
            </a-list-item>
            <a-list-item>
              <router-link to="/prediction">
                内涝风险预测
              </router-link>
            </a-list-item>
            <a-list-item>
              <router-link to="/chat">
                智能对话助手
              </router-link>
            </a-list-item>
          </a-list>
        </a-card>
      </a-col>
      <a-col :span="12">
        <a-card title="系统状态">
          <a-descriptions bordered>
            <a-descriptions-item label="后端服务">
              <a-tag :color="backendStatus ? 'green' : 'red'">
                {{ backendStatus ? '运行中' : '未运行' }}
              </a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="API连接">
              <a-tag :color="apiStatus ? 'green' : 'red'">
                {{ apiStatus ? '正常' : '异常' }}
              </a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="数据同步">
              <a-tag :color="dataStatus ? 'green' : 'yellow'">
                {{ dataStatus ? '已同步' : '待同步' }}
              </a-tag>
            </a-descriptions-item>
          </a-descriptions>
        </a-card>
      </a-col>
    </a-row>
  </a-card>
</template>

<script>
import { ref, onMounted } from 'vue'
import axios from 'axios'

export default {
  name: 'Home',
  setup() {
    const stats = ref({
      total_nodes: 0,
      total_length: 0,
      suggestions: 0
    })
    const backendStatus = ref(false)
    const apiStatus = ref(false)
    const dataStatus = ref(false)

    const checkStatus = async () => {
      try {
        const response = await axios.get('/api/agent/health')
        backendStatus.value = true
        apiStatus.value = true
      } catch (error) {
        backendStatus.value = false
        apiStatus.value = false
      }
    }

    const getStats = async () => {
      try {
        const response = await axios.get('/api/agent/analyze/pipeline')
        if (response.data.success) {
          const data = response.data.data
          stats.value = {
            total_nodes: data.total_nodes,
            total_length: data.total_length,
            suggestions: data.critical_nodes.length
          }
          dataStatus.value = true
        }
      } catch (error) {
        console.error('获取统计数据失败:', error)
      }
    }

    onMounted(() => {
      checkStatus()
      getStats()
    })

    return {
      stats,
      backendStatus,
      apiStatus,
      dataStatus
    }
  }
}
</script>

<style scoped>
.home-card {
  margin: 0 auto;
  max-width: 1200px;
}
</style>