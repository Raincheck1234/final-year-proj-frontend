<template>
  <el-drawer
    v-model="visible"
    :title="'Chat with ' + contactName"
    size="450px"
    @opened="scrollToBottom"
    class="chat-drawer"
  >
    <div class="chat-container">
      <div ref="messageBox" class="message-list">
        <div v-if="messages.length === 0" class="no-messages">
          <el-empty description="No messages yet. Say hi!" :image-size="80"></el-empty>
        </div>
        
        <div
          v-for="msg in messages"
          :key="msg.messageId"
          :class="['message-item', msg.senderId === currentUserId ? 'msg-me' : 'msg-other']"
        >
          <div class="msg-content-wrapper">
            <div class="msg-sender-name" v-if="msg.senderId !== currentUserId">
              {{ contactName }}
            </div>
            <div class="msg-content">
              <div class="msg-text">{{ msg.content }}</div>
              <div class="msg-time">{{ formatTime(msg.createdAt) }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="input-area">
        <el-input
          v-model="inputText"
          type="textarea"
          :rows="4"
          resize="none"
          placeholder="Type a message... (Ctrl + Enter to send)"
          @keydown.ctrl.enter.prevent="sendMessage"
        />
        <div class="button-row">
          <el-button 
            type="primary" 
            :icon="Position" 
            @click="sendMessage" 
            :disabled="!inputText.trim()"
          >
            Send
          </el-button>
        </div>
      </div>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import request from '../../../api/request'
import { ElMessage, ElNotification } from 'element-plus'
import { Position } from '@element-plus/icons-vue'

const props = defineProps<{
  currentUserId: number | null
}>()

const visible = ref(false)
const contactId = ref<number | null>(null)
const contactName = ref('')
const messages = ref<any[]>([])
const inputText = ref('')
const messageBox = ref<HTMLElement | null>(null)
let socket: WebSocket | null = null

// 初始化 WebSocket (全局保持连接以接收后台通知)
const initWebSocket = () => {
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return
  const token = localStorage.getItem('token')
  if (!token) return

  // 连接后端的 WebSocket 节点
  const wsUrl = `ws://localhost:8080/ws/chat?token=${token}`
  socket = new WebSocket(wsUrl)

  socket.onopen = () => {
    console.log('WebSocket connection established.')
  }

  socket.onmessage = (event) => {
    const newMsg = JSON.parse(event.data)
    
    // 判断这条消息是否属于当前正在打开的聊天窗口
    const isCurrentChat = 
      (newMsg.senderId === contactId.value && newMsg.receiverId === props.currentUserId) ||
      (newMsg.senderId === props.currentUserId && newMsg.receiverId === contactId.value);

    if (visible.value && isCurrentChat) {
      // 1. 如果窗口开着且属于该会话，直接推入数组并滚动到底部
      messages.value.push(newMsg)
      scrollToBottom()
    } else if (newMsg.senderId !== props.currentUserId) {
      // 2. 如果窗口没开，或者是别人发来的消息，则弹出全局系统通知
      ElNotification({
        title: 'New Message',
        message: 'You have received a new chat message.',
        type: 'info',
        position: 'bottom-right'
      })
    }
  }

  socket.onclose = () => {
    console.warn('WebSocket disconnected. Attempting to reconnect in 3s...')
    setTimeout(initWebSocket, 3000) // 断线自动重连机制
  }

  socket.onerror = (error) => {
    console.error('WebSocket Error:', error)
  }
}

const sendMessage = () => {
  if (!inputText.value.trim() || !contactId.value) return
  
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    ElMessage.warning('Network disconnected. Reconnecting...')
    initWebSocket()
    return
  }

  // 发送 JSON 格式消息给后端
  socket.send(JSON.stringify({
    receiverId: contactId.value,
    content: inputText.value.trim()
  }))
  
  // 清空输入框 (注意：不需要手动 push 到 messages，因为后端会 echo(回显) 给发送者)
  inputText.value = ''
}

// 暴露给 Dashboard.vue 调用的方法，注意名字必须是 openChat
const openChat = async (id: number, name: string) => {
  contactId.value = id
  contactName.value = name
  visible.value = true

  // 每次打开确保连接存活
  initWebSocket()

  // 加载与该用户的历史聊天记录
  try {
    const res: any = await request.get(`/chat/history/${id}`)
    if (res.code === 200) {
      messages.value = res.data
    }
  } catch (error) {
    ElMessage.error('Failed to load chat history')
  }

  scrollToBottom()
}

// 保持滚动条在最底部
const scrollToBottom = () => {
  nextTick(() => {
    if (messageBox.value) {
      messageBox.value.scrollTop = messageBox.value.scrollHeight
    }
  })
}

// 格式化时间戳
const formatTime = (s: string) => {
  return s ? new Date(s).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
}

// 暴露出方法
defineExpose({ openChat })

// 在 Dashboard 挂载这个组件时，直接建立底层连接，用于随时接收通知
onMounted(() => {
  initWebSocket()
})

onUnmounted(() => {
  if (socket) {
    socket.onclose = null // 移除重连逻辑，彻底关闭
    socket.close()
  }
})
</script>

<style scoped>
/* 修改原有的样式，使其更符合现代 IM 软件的美感 */
.chat-container { 
  display: flex; 
  flex-direction: column; 
  height: 100%; 
  background-color: #f5f7fa; 
}
.message-list { 
  flex: 1; 
  overflow-y: auto; 
  padding: 20px; 
}
.no-messages { 
  height: 100%; 
  display: flex; 
  justify-content: center; 
  align-items: center; 
}
.message-item { 
  display: flex; 
  margin-bottom: 20px; 
  width: 100%; 
}
.msg-content-wrapper { 
  display: flex; 
  flex-direction: column; 
  max-width: 75%; 
}
.msg-sender-name { 
  font-size: 12px; 
  color: #909399; 
  margin-bottom: 4px; 
  margin-left: 4px; 
}
.msg-content { 
  padding: 10px 14px; 
  border-radius: 8px; 
  font-size: 14px; 
  position: relative; 
  word-wrap: break-word; 
}

/* 自己发的消息靠右，绿色气泡 */
.msg-me { 
  justify-content: flex-end; 
}
.msg-me .msg-content-wrapper { 
  align-items: flex-end; 
}
.msg-me .msg-content { 
  background: #95ec69; 
  color: #333; 
  border-top-right-radius: 2px; 
}

/* 对方发的消息靠左，白色气泡 */
.msg-other { 
  justify-content: flex-start; 
}
.msg-other .msg-content { 
  background: #fff; 
  border: 1px solid #ebeef5; 
  border-top-left-radius: 2px; 
}

.msg-time { 
  font-size: 11px; 
  color: #a8abb2; 
  margin-top: 6px; 
  text-align: right; 
}
.input-area { 
  background: #fff; 
  padding: 15px; 
  border-top: 1px solid #dcdfe6; 
}
.button-row { 
  display: flex; 
  justify-content: flex-end; 
  margin-top: 10px; 
}
</style>