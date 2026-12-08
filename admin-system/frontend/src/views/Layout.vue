<template>
  <a-layout style="min-height: 100vh">
    <a-layout-sider v-model:collapsed="collapsed" collapsible theme="dark" :width="220">
      <div class="sider-logo">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
        </svg>
        <span v-show="!collapsed" class="sider-title">内涝分析管理</span>
      </div>

      <a-menu v-model:selectedKeys="selectedKeys" theme="dark" mode="inline" @click="onMenuClick">
        <a-menu-item key="/dashboard">
          <template #icon><DashboardOutlined /></template>
          <span>系统概览</span>
        </a-menu-item>
        <a-sub-menu key="pipeline">
          <template #icon><ApartmentOutlined /></template>
          <template #title>管网管理</template>
          <a-menu-item key="/pipeline/nodes">管网节点</a-menu-item>
          <a-menu-item key="/pipeline/conduits">管网管段</a-menu-item>
        </a-sub-menu>
        <a-menu-item key="/simulations">
          <template #icon><ExperimentOutlined /></template>
          <span>模拟记录</span>
        </a-menu-item>
        <a-menu-item key="/users">
          <template #icon><TeamOutlined /></template>
          <span>用户管理</span>
        </a-menu-item>
        <a-menu-item key="/agent">
          <template #icon><RobotOutlined /></template>
          <span>智能助手</span>
        </a-menu-item>
      </a-menu>
    </a-layout-sider>

    <a-layout>
      <a-layout-header class="admin-header">
        <div class="header-left">
          <a-breadcrumb>
            <a-breadcrumb-item>首页</a-breadcrumb-item>
            <a-breadcrumb-item>{{ currentRoute?.meta?.title || '系统概览' }}</a-breadcrumb-item>
          </a-breadcrumb>
        </div>
        <div class="header-right">
          <a-dropdown>
            <span class="user-info">
              <a-avatar size="small" style="background-color: #1890ff; margin-right: 8px">
                {{ (user?.realName || user?.username || 'U')[0] }}
              </a-avatar>
              {{ user?.realName || user?.username || '用户' }}
            </span>
            <template #overlay>
              <a-menu>
                <a-menu-item @click="goToMainSystem">
                  <RocketOutlined /> 进入主系统
                </a-menu-item>
                <a-menu-divider />
                <a-menu-item @click="handleLogout">
                  <LogoutOutlined /> 退出登录
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
        </div>
      </a-layout-header>

      <a-layout-content class="admin-content">
        <router-view />
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<script setup>
import { ref, computed, watch } from "vue";
import { useRouter, useRoute } from "vue-router";
import {
  DashboardOutlined, ApartmentOutlined, ExperimentOutlined,
  TeamOutlined, LogoutOutlined, RocketOutlined, RobotOutlined,
} from "@ant-design/icons-vue";
import { getUser, removeToken } from "@/utils/auth";

const router = useRouter();
const route = useRoute();
const collapsed = ref(false);
const user = ref(getUser());
const selectedKeys = ref([route.path]);

const currentRoute = computed(() => route);

watch(() => route.path, (path) => {
  selectedKeys.value = [path];
});

function onMenuClick({ key }) {
  router.push(key);
}

function goToMainSystem() {
  window.open("http://localhost:8089", "_blank");
}

function handleLogout() {
  removeToken();
  router.push("/login");
}
</script>

<style scoped>
.sider-logo {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #fff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.sider-title {
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
}

.admin-header {
  background: #fff;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  height: 56px;
  line-height: 56px;
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  cursor: pointer;
  display: flex;
  align-items: center;
  color: #333;
}

.admin-content {
  margin: 20px;
  padding: 24px;
  background: #fff;
  border-radius: 8px;
  min-height: 280px;
}
</style>
