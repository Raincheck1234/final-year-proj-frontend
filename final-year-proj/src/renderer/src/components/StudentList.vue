<template>
  <div class="student-list-container">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="title">My Advisees</span>
          <el-tag type="info">{{ projectList.length }} Students</el-tag>
        </div>
      </template>

      <el-table :data="projectList" stripe v-loading="loading" style="width: 100%">
        <el-table-column prop="projectId" label="Project ID" width="100" />
        <el-table-column prop="studentName" label="Student Name" width="150" />
        
        <el-table-column prop="projectTitle" label="Project Title" min-width="200">
          <template #default="{ row }">
            <el-link v-if="row.githubLink" type="primary" :href="row.githubLink" target="_blank"
              style="font-weight: bold;">
              {{ row.projectTitle }}
              <el-icon class="el-icon--right"><TopRight /></el-icon>
            </el-link>
            <span v-else>{{ row.projectTitle }}</span>
          </template>
        </el-table-column>

        <el-table-column label="Quick Contact" width="150">
          <template #default="{ row }">
            <el-button 
              type="primary" 
              size="small" 
              :icon="ChatDotRound"
              @click="handleChatClick(row)"
            >Chat</el-button>
          </template>
        </el-table-column>

        <el-table-column label="Status" width="120">
          <template #default="{ row }">
            <el-tag :type="row.status === 'COMPLETED' ? 'success' : 'warning'">
              {{ row.status || 'IN_PROGRESS' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="Action" width="150" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="$emit('viewReview', row)">
              Review Progress
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import request from '../../../api/request'
import { ElMessage } from 'element-plus'
import { TopRight, ChatDotRound } from '@element-plus/icons-vue'

const emit = defineEmits(['viewReview', 'open-chat'])

const projectList = ref([])
const loading = ref(false)

const handleChatClick = (row: any) => {
  if (!row.studentId) {
    ElMessage.error('Student ID missing, cannot start chat')
    return
  }
  emit('open-chat', { 
    id: row.studentId, 
    name: row.studentName 
  })
}

const fetchMyStudents = async () => {
  loading.value = true
  try {
    const res: any = await request.get('/supervisor/projects/my-students')
    if (res.code === 200) {
      projectList.value = res.data
    }
  } catch (error) {
    ElMessage.error('Server connection failed')
  } finally {
    loading.value = false
  }
}

onMounted(fetchMyStudents)
</script>

<style scoped>
.student-list-container {
  padding: 10px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

:deep(.el-table__cell) {
  padding: 12px 0;
}
</style>