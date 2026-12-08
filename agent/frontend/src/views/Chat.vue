<template>
  <div class="chat-page">
    <div class="messages-container" ref="messagesContainer">
      <div v-if="messages.length === 1" class="welcome-section">
        <div class="welcome-title">
          <span class="title-icon">🌊</span>
          <span>智能管网助手</span>
        </div>
        <div class="welcome-subtitle">我可以帮您分析管网数据、预测内涝风险、优化管网布局</div>
        
        <div class="suggestion-cards">
          <div class="suggestion-card" @click="useSuggestion('分析一下管网的整体情况')">
            <div class="suggestion-icon">📊</div>
            <div class="suggestion-title">分析管网数据</div>
            <div class="suggestion-desc">查看管网的整体情况</div>
          </div>
          <div class="suggestion-card" @click="useSuggestion('预测一下50mm降雨量的内涝风险')">
            <div class="suggestion-icon">🌧️</div>
            <div class="suggestion-title">内涝风险预测</div>
            <div class="suggestion-desc">评估不同降雨量下的风险</div>
          </div>
          <div class="suggestion-card" @click="useSuggestion('给一些管网布局的优化建议')">
            <div class="suggestion-icon">🔧</div>
            <div class="suggestion-title">管网布局优化</div>
            <div class="suggestion-desc">获取改进建议</div>
          </div>
        </div>
      </div>
      
      <div v-else class="messages-list">
        <div 
          v-for="(message, index) in messages" 
          :key="index" 
          :class="['message-wrapper', message.type]"
        >
          <div class="message-inner">
            <div class="avatar">
              <span v-if="message.type === 'user'" class="avatar-icon">👤</span>
              <span v-else class="avatar-icon">🤖</span>
            </div>
            <div class="message-content">
              <div class="message-text">{{ message.content }}</div>
              <div v-if="message.loading" class="typing-indicator">
                <span class="dot"></span>
                <span class="dot"></span>
                <span class="dot"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div class="input-container">
      <div class="input-wrapper">
        <a-textarea
          v-model:value="inputMessage"
          placeholder="发送消息..."
          class="chat-textarea"
          :rows="1"
          :auto-size="{ minRows: 1, maxRows: 8 }"
          @keydown.enter="handleKeyDown"
        />
        <a-button 
          type="primary" 
          class="send-button"
          @click="sendMessage" 
          :loading="sending"
          :disabled="!inputMessage.trim()"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M22 2L11 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </a-button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import axios from 'axios'

export default {
  name: 'Chat',
  setup() {
    const messagesContainer = ref(null)
    const messages = ref([
      {
        type: 'system',
        content: '您好！我是智能管网分析助手，请告诉我需要什么帮助？'
      }
    ])
    const inputMessage = ref('')
    const sending = ref(false)

    const scrollToBottom = () => {
      nextTick(() => {
        if (messagesContainer.value) {
          messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
        }
      })
    }

    const sendMessage = async () => {
      if (!inputMessage.value.trim() || sending.value) return

      const query = inputMessage.value
      inputMessage.value = ''
      
      messages.value.push({
        type: 'user',
        content: query
      })
      
      const aiMessageIndex = messages.value.length
      messages.value.push({
        type: 'ai',
        content: '',
        loading: true
      })
      
      sending.value = true
      scrollToBottom()

      try {
        const response = await axios.post('/api/agent/langchain/query', {
          query: query
        })
        
        messages.value[aiMessageIndex].loading = false
        
        if (response.data.success) {
          messages.value[aiMessageIndex].content = response.data.data
        } else {
          messages.value[aiMessageIndex].content = '抱歉，处理您的请求时出错，请稍后再试。'
        }
      } catch (error) {
        messages.value[aiMessageIndex].loading = false
        messages.value[aiMessageIndex].content = '连接服务器失败，请检查网络连接。'
      } finally {
        sending.value = false
        scrollToBottom()
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        sendMessage()
      }
    }

    const useSuggestion = (text) => {
      inputMessage.value = text
      nextTick(() => {
        sendMessage()
      })
    }

    const handleQuickAction = (event) => {
      const action = event.detail
      if (action && action.prompt) {
        useSuggestion(action.prompt)
      }
    }

    onMounted(() => {
      window.addEventListener('quick-action', handleQuickAction)
    })

    onUnmounted(() => {
      window.removeEventListener('quick-action', handleQuickAction)
    })

    return {
      messagesContainer,
      messages,
      inputMessage,
      sending,
      sendMessage,
      handleKeyDown,
      useSuggestion
    }
  }
}
</script>

<style scoped>
.chat-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #ffffff;
}

.messages-container {
  flex: 1;
  overflow-y: auto;
}

.welcome-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  padding: 40px 20px;
}

.welcome-title {
  font-size: 32px;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.title-icon {
  font-size: 36px;
}

.welcome-subtitle {
  font-size: 16px;
  color: #666666;
  margin-bottom: 48px;
}

.suggestion-cards {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  justify-content: center;
  max-width: 900px;
}

.suggestion-card {
  background: #ffffff;
  border: 1px solid #e5e5e5;
  border-radius: 12px;
  padding: 20px;
  cursor: pointer;
  transition: all 0.2s;
  width: 220px;
  text-align: left;
}

.suggestion-card:hover {
  border-color: #10a37f;
  background: #f7f7f8;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.suggestion-icon {
  font-size: 28px;
  margin-bottom: 12px;
}

.suggestion-title {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 6px;
}

.suggestion-desc {
  font-size: 14px;
  color: #666666;
}

.messages-list {
  max-width: 800px;
  margin: 0 auto;
  padding: 0 20px;
}

.message-wrapper {
  padding: 24px 0;
}

.message-wrapper.ai {
  background: #f7f7f8;
  margin: 0 -20px;
  padding: 24px 20px;
}

.message-inner {
  max-width: 800px;
  margin: 0 auto;
  display: flex;
  gap: 24px;
}

.avatar {
  flex-shrink: 0;
  width: 30px;
  height: 30px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.message-wrapper.user .avatar {
  background: #5436da;
}

.message-wrapper.ai .avatar,
.message-wrapper.system .avatar {
  background: #10a37f;
}

.avatar-icon {
  font-size: 18px;
}

.message-content {
  flex: 1;
  min-width: 0;
}

.message-text {
  font-size: 16px;
  color: #1a1a1a;
  line-height: 1.75;
  white-space: pre-wrap;
  word-wrap: break-word;
}

.typing-indicator {
  display: inline-flex;
  gap: 4px;
  margin-top: 8px;
}

.typing-indicator .dot {
  width: 6px;
  height: 6px;
  background: #999999;
  border-radius: 50%;
  animation: typing 1.4s infinite;
}

.typing-indicator .dot:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-indicator .dot:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing {
  0%, 60%, 100% {
    transform: translateY(0);
    opacity: 0.5;
  }
  30% {
    transform: translateY(-6px);
    opacity: 1;
  }
}

.input-container {
  padding: 24px 20px;
  background: #ffffff;
  border-top: 1px solid #e5e5e5;
}

.input-wrapper {
  max-width: 800px;
  margin: 0 auto;
  display: flex;
  gap: 12px;
  align-items: flex-end;
  background: #ffffff;
  border-radius: 12px;
  padding: 12px 16px;
  border: 1px solid #d1d5db;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.05);
  transition: all 0.2s;
}

.input-wrapper:focus-within {
  border-color: #10a37f;
  box-shadow: 0 0 0 2px rgba(16, 163, 127, 0.1);
}

.chat-textarea {
  flex: 1;
  background: transparent !important;
  border: none !important;
  color: #1a1a1a !important;
  font-size: 16px;
  resize: none;
  max-height: 250px;
  line-height: 1.5;
}

.chat-textarea::placeholder {
  color: #9ca3af !important;
}

.chat-textarea:focus {
  box-shadow: none !important;
}

.send-button {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: #10a37f;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: white;
  padding: 0;
  transition: all 0.2s;
}

.send-button:not(:disabled):hover {
  background: #0d8a6a;
}

.send-button:disabled {
  background: #d1d5db;
  color: #9ca3af;
  cursor: not-allowed;
}
</style>