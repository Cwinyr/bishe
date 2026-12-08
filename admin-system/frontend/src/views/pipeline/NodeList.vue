<template>
  <div>
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px">
      <h2 style="margin: 0; font-weight: 600">管网节点管理</h2>
      <a-button type="primary" @click="showModal()">
        <template #icon><PlusOutlined /></template>
        新增节点
      </a-button>
    </div>

    <a-table :columns="columns" :dataSource="nodes" rowKey="id" :loading="loading" size="middle" bordered>
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'nodeType'">
          <a-tag :color="record.nodeType === 'OUTFALL' ? 'red' : 'blue'">{{ record.nodeType }}</a-tag>
        </template>
        <template v-if="column.key === 'coords'">
          {{ record.longitude?.toFixed(4) }}, {{ record.latitude?.toFixed(4) }}
        </template>
        <template v-if="column.key === 'action'">
          <a-button type="link" size="small" @click="showModal(record)">编辑</a-button>
          <a-popconfirm title="确定删除该节点？" @confirm="handleDelete(record.id)">
            <a-button type="link" danger size="small">删除</a-button>
          </a-popconfirm>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="visible" :title="editingId ? '编辑节点' : '新增节点'" @ok="handleSubmit" :confirmLoading="submitting">
      <a-form :model="form" layout="vertical">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="节点编号" required>
              <a-input v-model:value="form.nodeName" placeholder="如 J1" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="节点类型" required>
              <a-select v-model:value="form.nodeType">
                <a-select-option value="JUNCTION">JUNCTION (检查井)</a-select-option>
                <a-select-option value="OUTFALL">OUTFALL (出水口)</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="经度" required>
              <a-input-number v-model:value="form.longitude" :step="0.0001" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="纬度" required>
              <a-input-number v-model:value="form.latitude" :step="0.0001" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="高程(m)">
              <a-input-number v-model:value="form.elevation" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="最大深度(m)">
              <a-input-number v-model:value="form.maxDepth" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="不透水率(%)">
              <a-input-number v-model:value="form.impervPercent" :min="0" :max="100" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="汇水面积(ha)">
              <a-input-number v-model:value="form.catchmentArea" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="汇水宽度(m)">
              <a-input-number v-model:value="form.catchmentWidth" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from "vue";
import { message } from "ant-design-vue";
import { PlusOutlined } from "@ant-design/icons-vue";
import { getNodes, addNode, updateNode, deleteNode } from "@/api/pipeline";

const loading = ref(false);
const visible = ref(false);
const submitting = ref(false);
const editingId = ref(null);
const nodes = ref([]);

const defaultForm = {
  nodeName: "", nodeType: "JUNCTION", longitude: null, latitude: null,
  elevation: 0, maxDepth: 2.0, catchmentArea: 0, catchmentWidth: 0, impervPercent: 50,
};
const form = reactive({ ...defaultForm });

const columns = [
  { title: "编号", dataIndex: "nodeName", key: "nodeName", width: 80 },
  { title: "类型", key: "nodeType", width: 100 },
  { title: "坐标", key: "coords", width: 180 },
  { title: "高程(m)", dataIndex: "elevation", width: 90 },
  { title: "最大深度(m)", dataIndex: "maxDepth", width: 110 },
  { title: "汇水面积(ha)", dataIndex: "catchmentArea", width: 120 },
  { title: "不透水率(%)", dataIndex: "impervPercent", width: 110 },
  { title: "操作", key: "action", width: 140, fixed: "right" },
];

onMounted(fetchData);

async function fetchData() {
  loading.value = true;
  try {
    const res = await getNodes();
    nodes.value = res.data;
  } finally {
    loading.value = false;
  }
}

function showModal(record) {
  if (record) {
    editingId.value = record.id;
    Object.assign(form, record);
  } else {
    editingId.value = null;
    Object.assign(form, defaultForm);
  }
  visible.value = true;
}

async function handleSubmit() {
  submitting.value = true;
  try {
    if (editingId.value) {
      await updateNode(editingId.value, form);
      message.success("更新成功");
    } else {
      await addNode(form);
      message.success("添加成功");
    }
    visible.value = false;
    fetchData();
  } finally {
    submitting.value = false;
  }
}

async function handleDelete(id) {
  await deleteNode(id);
  message.success("删除成功");
  fetchData();
}
</script>
