<template>
  <div>
    <h2 style="margin: 0 0 16px; font-weight: 600">模拟记录管理</h2>

    <a-table :columns="columns" :dataSource="records" rowKey="id" :loading="loading" size="middle" bordered>
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'status'">
          <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
        </template>
        <template v-if="column.key === 'rain'">
          {{ record.rainDuration }}min / {{ record.rainIntensity }}mm/h
        </template>
        <template v-if="column.key === 'createdAt'">
          {{ formatDate(record.createdAt) }}
        </template>
        <template v-if="column.key === 'action'">
          <a-popconfirm title="确定删除该记录？" @confirm="handleDelete(record.id)">
            <a-button type="link" danger size="small">删除</a-button>
          </a-popconfirm>
        </template>
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { message } from "ant-design-vue";
import { getSimulations, deleteSimulation } from "@/api/simulation";

const loading = ref(false);
const records = ref([]);

const columns = [
  { title: "运行ID", dataIndex: "runId", width: 160, ellipsis: true },
  { title: "操作用户", dataIndex: "username", width: 100 },
  { title: "模拟类型", dataIndex: "simType", width: 100 },
  { title: "降雨参数", key: "rain", width: 160 },
  { title: "重现期(年)", dataIndex: "returnPeriod", width: 110 },
  { title: "状态", key: "status", width: 100 },
  { title: "创建时间", key: "createdAt", width: 170 },
  { title: "操作", key: "action", width: 80 },
];

onMounted(fetchData);

async function fetchData() {
  loading.value = true;
  try {
    const res = await getSimulations();
    records.value = res.data;
  } finally {
    loading.value = false;
  }
}

function statusColor(s) {
  const map = { completed: "green", running: "blue", pending: "default", failed: "red" };
  return map[s] || "default";
}

function statusText(s) {
  const map = { completed: "已完成", running: "运行中", pending: "等待中", failed: "失败" };
  return map[s] || s;
}

function formatDate(d) {
  if (!d) return "-";
  return new Date(d).toLocaleString("zh-CN");
}

async function handleDelete(id) {
  await deleteSimulation(id);
  message.success("删除成功");
  fetchData();
}
</script>
