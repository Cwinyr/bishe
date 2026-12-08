<template>
  <div>
    <h2 style="margin: 0 0 24px; font-weight: 600; color: #1a1a1a">系统概览</h2>

    <a-row :gutter="16">
      <a-col :span="6">
        <a-card class="stat-card stat-blue">
          <a-statistic title="注册用户" :value="overview.userCount || 0" :value-style="{ color: '#1890ff' }">
            <template #prefix><TeamOutlined /></template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card class="stat-card stat-green">
          <a-statistic title="管网节点" :value="overview.pipeline?.nodeCount || 0" :value-style="{ color: '#52c41a' }">
            <template #prefix><EnvironmentOutlined /></template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card class="stat-card stat-orange">
          <a-statistic title="管网管段" :value="overview.pipeline?.conduitCount || 0" :value-style="{ color: '#fa8c16' }">
            <template #prefix><ApartmentOutlined /></template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card class="stat-card stat-purple">
          <a-statistic title="模拟次数" :value="overview.simulation?.total || 0" :value-style="{ color: '#722ed1' }">
            <template #prefix><ExperimentOutlined /></template>
          </a-statistic>
        </a-card>
      </a-col>
    </a-row>

    <a-row :gutter="16" style="margin-top: 20px">
      <a-col :span="12">
        <a-card title="管网总览" size="small">
          <a-descriptions :column="2" bordered size="small">
            <a-descriptions-item label="节点总数">{{ overview.pipeline?.nodeCount || 0 }} 个</a-descriptions-item>
            <a-descriptions-item label="管段总数">{{ overview.pipeline?.conduitCount || 0 }} 条</a-descriptions-item>
            <a-descriptions-item label="管道总长度">{{ formatLength(overview.pipeline?.totalLength) }}</a-descriptions-item>
            <a-descriptions-item label="坐标系">WGS84 (EPSG:4326)</a-descriptions-item>
          </a-descriptions>
        </a-card>
      </a-col>
      <a-col :span="12">
        <a-card title="模拟统计" size="small">
          <a-descriptions :column="2" bordered size="small">
            <a-descriptions-item label="总模拟次数">{{ overview.simulation?.total || 0 }}</a-descriptions-item>
            <a-descriptions-item label="已完成">
              <a-tag color="green">{{ overview.simulation?.completed || 0 }}</a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="进行中">
              <a-tag color="blue">{{ overview.simulation?.running || 0 }}</a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="失败">
              <a-tag color="red">{{ overview.simulation?.failed || 0 }}</a-tag>
            </a-descriptions-item>
          </a-descriptions>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { TeamOutlined, EnvironmentOutlined, ApartmentOutlined, ExperimentOutlined } from "@ant-design/icons-vue";
import { getOverview } from "@/api/dashboard";

const overview = ref({});

onMounted(async () => {
  try {
    const res = await getOverview();
    overview.value = res.data;
  } catch (e) {
    // handled by interceptor
  }
});

function formatLength(meters) {
  if (!meters) return "0 m";
  if (meters > 1000) return (meters / 1000).toFixed(2) + " km";
  return meters.toFixed(1) + " m";
}
</script>

<style scoped>
.stat-card {
  border-radius: 8px;
  transition: box-shadow 0.3s;
}
.stat-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}
</style>
