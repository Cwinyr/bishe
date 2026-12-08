<template>
  <a-card title="管网数据分析" class="analysis-card">
    <a-spin :spinning="loading">
      <a-row :gutter="[16, 16]">
        <a-col :span="8">
          <a-card>
            <a-statistic title="节点总数" :value="analysisResult.total_nodes"></a-statistic>
          </a-card>
        </a-col>
        <a-col :span="8">
          <a-card>
            <a-statistic title="管道总数" :value="analysisResult.total_conduits"></a-statistic>
          </a-card>
        </a-col>
        <a-col :span="8">
          <a-card>
            <a-statistic title="管道总长度" :value="analysisResult.total_length" suffix="m"></a-statistic>
          </a-card>
        </a-col>
      </a-row>

      <a-divider />

      <a-row>
        <a-col :span="12">
          <a-card title="拓扑结构分析">
            <a-table :columns="topologyColumns" :data-source="topologyData" row-key="node_id"></a-table>
          </a-card>
        </a-col>
        <a-col :span="12">
          <a-card title="关键节点">
            <a-list v-if="analysisResult.critical_nodes.length > 0">
              <a-list-item v-for="node in analysisResult.critical_nodes" :key="node">
                {{ node }}
              </a-list-item>
            </a-list>
            <a-empty v-else description="无关键节点" />
          </a-card>
        </a-col>
      </a-row>

      <a-divider />

      <a-card title="优化建议">
        <a-list v-if="optimizationResult.suggestions.length > 0">
          <a-list-item v-for="(suggestion, index) in optimizationResult.suggestions" :key="index">
            <a-list-item-meta>
              <template #title>
                <span :class="suggestion.type === 'pipeline_length' ? 'warning' : 'error'">
                  {{ suggestion.message }}
                </span>
              </template>
              <template #description>
                <div v-if="suggestion.current_length">
                  当前长度: {{ suggestion.current_length }}m, 建议长度: {{ suggestion.suggested_length }}m
                </div>
              </template>
            </a-list-item-meta>
          </a-list-item>
        </a-list>
        <a-empty v-else description="无优化建议" />
      </a-card>
    </a-spin>
  </a-card>
</template>

<script>
import { ref, onMounted } from 'vue'
import axios from 'axios'

export default {
  name: 'Analysis',
  setup() {
    const loading = ref(true)
    const analysisResult = ref({
      total_nodes: 0,
      total_conduits: 0,
      total_length: 0,
      average_length: 0,
      node_density: 0,
      critical_nodes: [],
      topology_analysis: {
        in_degree: {},
        out_degree: {}
      }
    })
    const optimizationResult = ref({
      suggestions: [],
      total_suggestions: 0
    })

    const topologyColumns = [
      {
        title: '节点ID',
        dataIndex: 'node_id',
        key: 'node_id'
      },
      {
        title: '入度',
        dataIndex: 'in_degree',
        key: 'in_degree'
      },
      {
        title: '出度',
        dataIndex: 'out_degree',
        key: 'out_degree'
      }
    ]

    const topologyData = ref([])

    const analyzePipeline = async () => {
      try {
        loading.value = true
        const response = await axios.get('/api/agent/analyze/pipeline')
        if (response.data.success) {
          analysisResult.value = response.data.data
          // 转换拓扑数据
          const nodes = Object.keys(analysisResult.value.topology_analysis.in_degree)
          topologyData.value = nodes.map(node_id => ({
            node_id,
            in_degree: analysisResult.value.topology_analysis.in_degree[node_id],
            out_degree: analysisResult.value.topology_analysis.out_degree[node_id]
          }))
        }
      } catch (error) {
        console.error('分析管网失败:', error)
      } finally {
        loading.value = false
      }
    }

    const optimizeLayout = async () => {
      try {
        const response = await axios.get('/api/agent/optimize/layout')
        if (response.data.success) {
          optimizationResult.value = response.data.data
        }
      } catch (error) {
        console.error('优化布局失败:', error)
      }
    }

    onMounted(() => {
      analyzePipeline()
      optimizeLayout()
    })

    return {
      loading,
      analysisResult,
      optimizationResult,
      topologyColumns,
      topologyData
    }
  }
}
</script>

<style scoped>
.analysis-card {
  margin: 0 auto;
  max-width: 1200px;
}

.warning {
  color: #faad14;
}

.error {
  color: #f5222d;
}
</style>