<template>
  <div>
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px">
      <h2 style="margin: 0; font-weight: 600">管网管段管理</h2>
      <a-button type="primary" @click="showModal()">
        <template #icon><PlusOutlined /></template>
        新增管段
      </a-button>
    </div>

    <a-table :columns="columns" :dataSource="conduits" rowKey="id" :loading="loading" size="middle" bordered>
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'connection'">
          <a-tag color="blue">{{ record.fromNode }}</a-tag>
          <span style="margin: 0 4px">&rarr;</span>
          <a-tag color="green">{{ record.toNode }}</a-tag>
        </template>
        <template v-if="column.key === 'action'">
          <a-button type="link" size="small" @click="showModal(record)">编辑</a-button>
          <a-popconfirm title="确定删除该管段？" @confirm="handleDelete(record.id)">
            <a-button type="link" danger size="small">删除</a-button>
          </a-popconfirm>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="visible" :title="editingId ? '编辑管段' : '新增管段'" @ok="handleSubmit" :confirmLoading="submitting">
      <a-form :model="form" layout="vertical">
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="管段编号" required>
              <a-input v-model:value="form.conduitName" placeholder="如 C1" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="起始节点" required>
              <a-input v-model:value="form.fromNode" placeholder="如 J1" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="终止节点" required>
              <a-input v-model:value="form.toNode" placeholder="如 J2" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="长度(m)">
              <a-input-number v-model:value="form.length" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="管径(m)">
              <a-input-number v-model:value="form.diameter" :step="0.1" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="粗糙系数">
              <a-input-number v-model:value="form.roughness" :step="0.001" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="坡度">
              <a-input-number v-model:value="form.slope" :step="0.001" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="管材">
              <a-select v-model:value="form.material">
                <a-select-option value="PE">PE</a-select-option>
                <a-select-option value="PVC">PVC</a-select-option>
                <a-select-option value="HDPE">HDPE</a-select-option>
                <a-select-option value="混凝土">混凝土</a-select-option>
                <a-select-option value="铸铁">铸铁</a-select-option>
              </a-select>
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
import { getConduits, addConduit, updateConduit, deleteConduit } from "@/api/pipeline";

const loading = ref(false);
const visible = ref(false);
const submitting = ref(false);
const editingId = ref(null);
const conduits = ref([]);

const defaultForm = {
  conduitName: "", fromNode: "", toNode: "",
  length: 0, diameter: 0.6, roughness: 0.013, slope: 0, material: "PE",
};
const form = reactive({ ...defaultForm });

const columns = [
  { title: "编号", dataIndex: "conduitName", width: 80 },
  { title: "连接", key: "connection", width: 200 },
  { title: "长度(m)", dataIndex: "length", width: 100 },
  { title: "管径(m)", dataIndex: "diameter", width: 100 },
  { title: "粗糙系数", dataIndex: "roughness", width: 100 },
  { title: "管材", dataIndex: "material", width: 90 },
  { title: "操作", key: "action", width: 140, fixed: "right" },
];

onMounted(fetchData);

async function fetchData() {
  loading.value = true;
  try {
    const res = await getConduits();
    conduits.value = res.data;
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
      await updateConduit(editingId.value, form);
      message.success("更新成功");
    } else {
      await addConduit(form);
      message.success("添加成功");
    }
    visible.value = false;
    fetchData();
  } finally {
    submitting.value = false;
  }
}

async function handleDelete(id) {
  await deleteConduit(id);
  message.success("删除成功");
  fetchData();
}
</script>
