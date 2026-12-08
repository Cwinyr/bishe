<template>
  <div class="app">
    <a-layout class="layout">
      <a-layout-sider class="sidebar" width="260">
        <div class="sidebar-content">
          <div class="sidebar-header">
            <a-button class="new-chat-btn" @click="startNewChat">
              <span class="btn-icon">+</span> 新建对话
            </a-button>
          </div>
          
          <div class="chat-history">
            <div 
              v-for="(chat, index) in chatHistory" 
              :key="index"
              class="history-item"
              :class="{ active: activeChat === index }"
              @click="loadChat(index)"
            >
              <span class="history-icon">💬</span>
              <span class="history-text">{{ chat.title }}</span>
            </div>
          </div>
        </div>
        
        <div class="sidebar-footer">
          <div class="user-info">
            <div class="user-avatar">👤</div>
            <span class="user-name">用户</span>
          </div>
        </div>
      </a-layout-sider>
      
      <a-layout class="main-layout">
        <a-layout-content class="chat-content">
          <router-view />
        </a-layout-content>
      </a-layout>
    </a-layout>
  </div>
</template>

<script>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

export default {
  name: 'App',
  setup() {
    const router = useRouter()
    const activeChat = ref(0)
    
    const chatHistory = ref([
      { title: '管网数据分析对话', messages: [] },
    ])
    
    const startNewChat = () => {
      chatHistory.value.unshift({ title: '新对话', messages: [] })
      activeChat.value = 0
      router.push('/')
    }
    
    const loadChat = (index) => {
      activeChat.value = index
      router.push('/')
    }
    
    return {
      chatHistory,
      activeChat,
      startNewChat,
      loadChat
    }
  }
}
</script>

<style scoped>
.app {
  height: 100vh;
  overflow: hidden;
}

.layout {
  height: 100%;
}

.sidebar {
  background: #1a1a1a;
  display: flex;
  flex-direction: column;
  height: 100vh;
  border-right: 1px solid #2f2f2f;
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.sidebar-header {
  padding: 8px;
  margin-bottom: 8px;
}

.new-chat-btn {
  width: 100%;
  height: 48px;
  border-radius: 8px;
  font-size: 14px;
  background: transparent;
  border: 1px solid #4f4f4f;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s;
}

.new-chat-btn:hover {
  background: #2f2f2f;
  border-color: #5f5f5f;
}

.btn-icon {
  font-size: 16px;
}

.chat-history {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.history-item {
  height: 44px;
  border-radius: 8px;
  color: #e0e0e0;
  padding: 0 12px;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.history-item:hover {
  background: #2f2f2f;
}

.history-item.active {
  background: #3f3f3f;
}

.history-icon {
  font-size: 14px;
  opacity: 0.7;
}

.history-text {
  font-size: 14px;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar-footer {
  padding: 8px;
  border-top: 1px solid #2f2f2f;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.user-info:hover {
  background: #2f2f2f;
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #4f4f4f;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

.user-name {
  color: #e0e0e0;
  font-size: 14px;
}

.main-layout {
  background: #ffffff;
  display: flex;
  flex-direction: column;
}

.chat-content {
  flex: 1;
  overflow: hidden;
  background: #ffffff;
}
</style>