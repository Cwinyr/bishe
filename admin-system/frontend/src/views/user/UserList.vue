<template>
  <div>
    <h2 style="margin: 0 0 16px; font-weight: 600">用户管理</h2>

    <a-table :columns="columns" :dataSource="users" rowKey="id" :loading="loading" size="middle" bordered>
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'role'">
          <a-tag :color="record.role === 'admin' ? 'red' : 'blue'">
            {{ record.role === 'admin' ? '管理员' : '普通用户' }}
          </a-tag>
        </template>
        <template v-if="column.key === 'status'">
          <a-switch
            :checked="record.status === 1"
            checked-children="启用"
            un-checked-children="禁用"
            @change="(checked) => handleStatusChange(record.id, checked)"
          />
        </template>
        <template v-if="column.key === 'createdAt'">
          {{ formatDate(record.createdAt) }}
        </template>
        <template v-if="column.key === 'action'">
          <a-button type="link" size="small" @click="showEdit(record)">编辑</a-button>
          <a-popconfirm title="确定删除该用户？" @confirm="handleDelete(record.id)">
            <a-button type="link" danger size="small">删除</a-button>
          </a-popconfirm>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="visible" title="编辑用户" @ok="handleSubmit" :confirmLoading="submitting">
      <a-form :model="form" layout="vertical">
        <a-form-item label="用户名">
          <a-input :value="form.username" disabled />
        </a-form-item>
        <a-form-item label="真实姓名">
          <a-input v-model:value="form.realName" />
        </a-form-item>
        <a-form-item label="角色">
          <a-select v-model:value="form.role">
            <a-select-option value="admin">管理员</a-select-option>
            <a-select-option value="user">普通用户</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="邮箱">
          <a-input v-model:value="form.email" />
        </a-form-item>
        <a-form-item label="手机">
          <a-input v-model:value="form.phone" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from "vue";
import { message } from "ant-design-vue";
import { getUsers, updateUser, updateUserStatus, deleteUser } from "@/api/user";

const loading = ref(false);
const visible = ref(false);
const submitting = ref(false);
const users = ref([]);
const form = reactive({ id: null, username: "", realName: "", role: "user", email: "", phone: "" });

const columns = [
  { title: "ID", dataIndex: "id", width: 60 },
  { title: "用户名", dataIndex: "username", width: 120 },
  { title: "真实姓名", dataIndex: "realName", width: 120 },
  { title: "角色", key: "role", width: 100 },
  { title: "邮箱", dataIndex: "email", width: 180 },
  { title: "状态", key: "status", width: 100 },
  { title: "注册时间", key: "createdAt", width: 170 },
  { title: "操作", key: "action", width: 140 },
];

onMounted(fetchData);

async function fetchData() {
  loading.value = true;
  try {
    const res = await getUsers();
    users.value = res.data;
  } finally {
    loading.value = false;
  }
}

function showEdit(record) {
  Object.assign(form, record);
  visible.value = true;
}

async function handleSubmit() {
  submitting.value = true;
  try {
    await updateUser(form.id, form);
    message.success("更新成功");
    visible.value = false;
    fetchData();
  } finally {
    submitting.value = false;
  }
}

async function handleStatusChange(id, checked) {
  await updateUserStatus(id, checked ? 1 : 0);
  message.success("状态已更新");
  fetchData();
}

async function handleDelete(id) {
  await deleteUser(id);
  message.success("删除成功");
  fetchData();
}

function formatDate(d) {
  if (!d) return "-";
  return new Date(d).toLocaleString("zh-CN");
}
</script>
