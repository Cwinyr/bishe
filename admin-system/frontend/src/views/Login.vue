<template>
  <div class="login-container">
    <div class="login-bg">
      <div class="login-particles">
        <span v-for="i in 20" :key="i" class="particle" :style="particleStyle(i)"></span>
      </div>
    </div>
    <div class="login-card">
      <div class="login-header">
        <div class="login-icon">
          <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
          </svg>
        </div>
        <h1>城市内涝模拟分析系统</h1>
        <p class="login-subtitle">后台管理平台</p>
      </div>

      <!-- 登录表单 -->
      <a-form v-if="!isRegister" :model="loginForm" @finish="handleLogin" layout="vertical" class="login-form">
        <a-form-item name="username" :rules="[{ required: true, message: '请输入用户名' }]">
          <a-input v-model:value="loginForm.username" placeholder="用户名" size="large" :prefix="h(UserOutlined)" />
        </a-form-item>
        <a-form-item name="password" :rules="[{ required: true, message: '请输入密码' }]">
          <a-input-password v-model:value="loginForm.password" placeholder="密码" size="large" :prefix="h(LockOutlined)" @pressEnter="handleLogin" />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" html-type="submit" size="large" block :loading="loading" class="login-btn">
            登 录
          </a-button>
        </a-form-item>
        <div class="login-footer">
          <span>还没有账号？</span>
          <a class="switch-link" @click="isRegister = true">立即注册</a>
        </div>
      </a-form>

      <!-- 注册表单 -->
      <a-form v-else :model="regForm" @finish="handleRegister" layout="vertical" class="login-form">
        <a-form-item name="username" :rules="[{ required: true, message: '请输入用户名' }, { min: 3, message: '用户名至少3个字符' }]">
          <a-input v-model:value="regForm.username" placeholder="用户名（至少3个字符）" size="large" :prefix="h(UserOutlined)" />
        </a-form-item>
        <a-form-item name="password" :rules="[{ required: true, message: '请输入密码' }, { min: 6, message: '密码至少6个字符' }]">
          <a-input-password v-model:value="regForm.password" placeholder="密码（至少6个字符）" size="large" :prefix="h(LockOutlined)" />
        </a-form-item>
        <a-form-item name="confirmPassword" :rules="[{ required: true, message: '请确认密码' }, { validator: checkConfirm }]">
          <a-input-password v-model:value="regForm.confirmPassword" placeholder="确认密码" size="large" :prefix="h(LockOutlined)" />
        </a-form-item>
        <a-form-item name="realName" :rules="[{ required: true, message: '请输入真实姓名' }]">
          <a-input v-model:value="regForm.realName" placeholder="真实姓名" size="large" :prefix="h(IdcardOutlined)" />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" html-type="submit" size="large" block :loading="loading" class="login-btn">
            注 册
          </a-button>
        </a-form-item>
        <div class="login-footer">
          <span>已有账号？</span>
          <a class="switch-link" @click="isRegister = false">返回登录</a>
        </div>
      </a-form>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, h } from "vue";
import { useRouter } from "vue-router";
import { UserOutlined, LockOutlined, IdcardOutlined } from "@ant-design/icons-vue";
import { message } from "ant-design-vue";
import { login, register } from "@/api/auth";
import { setToken, setUser } from "@/utils/auth";

const router = useRouter();
const loading = ref(false);
const isRegister = ref(false);

const loginForm = reactive({ username: "", password: "" });
const regForm = reactive({ username: "", password: "", confirmPassword: "", realName: "" });

function particleStyle(i) {
  const size = 2 + Math.random() * 4;
  return {
    width: size + "px",
    height: size + "px",
    left: Math.random() * 100 + "%",
    top: Math.random() * 100 + "%",
    animationDelay: Math.random() * 6 + "s",
    animationDuration: 4 + Math.random() * 6 + "s",
  };
}

async function checkConfirm(_rule, value) {
  if (value && value !== regForm.password) {
    return Promise.reject("两次密码输入不一致");
  }
  return Promise.resolve();
}

async function handleLogin() {
  loading.value = true;
  try {
    const res = await login(loginForm);
    setToken(res.data.token);
    setUser({
      username: res.data.username,
      realName: res.data.realName,
      role: res.data.role,
    });
    message.success("登录成功");
    router.push("/");
  } catch (e) {
    // handled by interceptor
  } finally {
    loading.value = false;
  }
}

async function handleRegister() {
  loading.value = true;
  try {
    await register({
      username: regForm.username,
      password: regForm.password,
      realName: regForm.realName,
    });
    message.success("注册成功，请登录");
    isRegister.value = false;
    loginForm.username = regForm.username;
    loginForm.password = "";
    regForm.username = "";
    regForm.password = "";
    regForm.confirmPassword = "";
    regForm.realName = "";
  } catch (e) {
    // handled by interceptor
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-container {
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.login-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #0c1426 0%, #1a2744 30%, #0d2137 60%, #091a2a 100%);
  z-index: 0;
}

.login-particles {
  position: absolute;
  inset: 0;
}

.particle {
  position: absolute;
  background: rgba(64, 169, 255, 0.5);
  border-radius: 50%;
  animation: float 5s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0) scale(1); opacity: 0.3; }
  50% { transform: translateY(-30px) scale(1.5); opacity: 0.8; }
}

.login-card {
  position: relative;
  z-index: 1;
  width: 420px;
  padding: 48px 40px 36px;
  background: rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(24px);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.4);
}

.login-header {
  text-align: center;
  margin-bottom: 36px;
}

.login-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  background: linear-gradient(135deg, #1890ff, #36cfc9);
  border-radius: 16px;
  color: white;
  margin-bottom: 16px;
}

.login-header h1 {
  color: #fff;
  font-size: 22px;
  font-weight: 600;
  margin: 0 0 4px;
  letter-spacing: 1px;
}

.login-subtitle {
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
  margin: 0;
}

.login-form :deep(.ant-input-affix-wrapper) {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  color: #fff;
}

.login-form :deep(.ant-input-affix-wrapper:hover),
.login-form :deep(.ant-input-affix-wrapper-focused) {
  border-color: #1890ff;
  background: rgba(255, 255, 255, 0.12);
}

.login-form :deep(.ant-input) {
  background: transparent;
  color: #fff;
}

.login-form :deep(.ant-input::placeholder) {
  color: rgba(255, 255, 255, 0.4);
}

.login-form :deep(.ant-input-prefix) {
  color: rgba(255, 255, 255, 0.5);
  margin-right: 8px;
}

.login-form :deep(.ant-input-suffix) {
  color: rgba(255, 255, 255, 0.5);
}

.login-btn {
  height: 44px;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  background: linear-gradient(135deg, #1890ff, #36cfc9);
  border: none;
  letter-spacing: 4px;
}

.login-btn:hover {
  background: linear-gradient(135deg, #40a9ff, #5cdbd3);
}

.login-footer {
  text-align: center;
  color: rgba(255, 255, 255, 0.35);
  font-size: 13px;
}

.switch-link {
  color: #1890ff;
  margin-left: 6px;
  cursor: pointer;
  transition: color 0.2s;
}

.switch-link:hover {
  color: #40a9ff;
}
</style>
