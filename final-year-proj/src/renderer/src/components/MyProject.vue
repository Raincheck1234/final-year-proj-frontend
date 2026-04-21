<template>
  <div class="my-project-page-wrapper" v-loading="loading">
    <div v-if="hasProject" class="my-project-container">

      <el-tabs v-model="activeTab" class="project-tabs">

        <el-tab-pane label="Project Details" name="details">
          <el-card class="info-card" shadow="never">
            <template #header>
              <div class="card-header">
                <span class="title-text">
                  <el-icon>
                    <Document />
                  </el-icon> Project Overview
                </span>
                <el-tag :type="getStatusType(projectInfo.status)" effect="dark">
                  {{ projectInfo.status || 'UNKNOWN' }}
                </el-tag>
              </div>
            </template>

            <el-descriptions :column="2" border>
              <el-descriptions-item label="Project Title" :span="2">
                <div style="display: flex; align-items: center; gap: 10px;">
                  <span class="highlight-title">{{ projectInfo.projectTitle || 'No Title Assigned' }}</span>
                  <el-link v-if="projectInfo.githubLink" type="primary" :href="projectInfo.githubLink" target="_blank">
                    <el-icon>
                      <Link />
                    </el-icon> Source Code
                  </el-link>
                </div>
              </el-descriptions-item>

              <el-descriptions-item label="Supervisor">
                <div style="display: flex; align-items: center; gap: 10px;">
                  <el-tag type="success" effect="plain">{{ projectInfo.supervisorName }}</el-tag>
                  <el-button type="primary" size="small" :icon="ChatDotRound"
                    @click="handleChatWithSupervisor">Chat</el-button>
                </div>
              </el-descriptions-item>

              <el-descriptions-item label="Project ID">
                <el-tag type="success" size="small"># {{ projectInfo.projectId }}</el-tag>
              </el-descriptions-item>

              <el-descriptions-item label="Description" :span="2">
                <p class="description-content">
                  {{ projectInfo.description || 'No description available for this project.' }}
                </p>
              </el-descriptions-item>
            </el-descriptions>
          </el-card>

          <el-card class="timeline-card" shadow="never" style="margin-top: 20px;">
            <template #header>
              <div class="card-header">
                <span class="title-text">
                  <el-icon>
                    <Memo />
                  </el-icon> Submission History
                </span>
                <el-button type="primary" size="small" plain @click="$emit('switchView', 'upload')">
                  Go to Submit
                </el-button>
              </div>
            </template>
            <el-timeline v-if="progressList.length > 0">
              <el-timeline-item v-for="(log, index) in progressList" :key="log.id"
                :timestamp="formatDate(log.createdAt)" :type="index === 0 ? 'primary' : ''">
                <el-card shadow="hover">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <h4 style="margin: 0;">{{ log.description }}</h4>
                    <!-- 添加的 GitHub 按钮，绑定后端的 commitLink 字段 -->
                    <el-link v-if="log.commitLink" type="primary" :href="log.commitLink" target="_blank"
                      :underline="false">
                      <el-button size="small" type="primary" plain :icon="Link">View on GitHub</el-button>
                    </el-link>
                  </div>
                </el-card>
              </el-timeline-item>
            </el-timeline>
            <el-empty v-else description="No progress logs yet." />
          </el-card>
        </el-tab-pane>

        <el-tab-pane label="Progress Benchmarks" name="benchmarks">
          <el-card class="timeline-card" shadow="never">
            <template #header>
              <div class="card-header">
                <span class="title-text">
                  <el-icon>
                    <DataLine />
                  </el-icon> Project Benchmarks
                </span>
                <el-button size="small" type="primary" plain @click="fetchBenchmarks" :loading="benchmarkLoading">
                  Refresh Status
                </el-button>
              </div>
            </template>

            <div class="benchmark-container">
              <el-timeline v-if="benchmarkList.length > 0">
                <el-timeline-item v-for="item in benchmarkList" :key="item.stageIndex"
                  :timestamp="'Deadline: ' + item.deadline" placement="top" :type="getBenchmarkNodeColor(item)">
                  <el-card shadow="hover" class="benchmark-card"
                    :class="{ 'is-overdue': item.isOverdue && !item.hasSubmitted }">
                    <div class="benchmark-header">
                      <span class="stage-title"><strong>Stage {{ item.stageIndex }}: {{ item.title }}</strong></span>
                      <el-tag :type="item.hasSubmitted ? 'success' : (item.isOverdue ? 'danger' : 'info')" effect="dark"
                        round>
                        {{ item.hasSubmitted ? 'Submitted' : (item.isOverdue ? 'Overdue' : 'Pending') }}
                      </el-tag>
                    </div>

                    <div class="benchmark-body">
                      <p v-if="item.hasSubmitted" class="file-link-p">
                        <el-icon>
                          <Document />
                        </el-icon>
                        File: <el-link :href="item.fileUrl" target="_blank" type="primary">{{ item.fileName }}</el-link>
                      </p>

                      <div v-if="item.comment" class="supervisor-comment">
                        <el-icon>
                          <ChatDotRound />
                        </el-icon>
                        <strong> Supervisor Feedback:</strong>
                        <span style="margin-left: 5px;">{{ item.comment }}</span>
                      </div>
                    </div>

                    <div class="benchmark-footer" v-if="item.needFile">
                      <el-upload v-if="!item.hasSubmitted || item.isOverdue"
                        :http-request="(param) => handleBenchmarkUpload(param, item.stageIndex)" :show-file-list="false"
                        accept=".pdf,.doc,.docx,.zip,.rar">
                        <el-button type="primary" size="small">Upload Benchmark</el-button>
                      </el-upload>
                      <el-button v-else type="success" size="small" plain disabled>
                        Upload Complete
                      </el-button>
                    </div>
                  </el-card>
                </el-timeline-item>
              </el-timeline>
              <el-empty v-else description="Loading benchmarks..." />
            </div>
          </el-card>
        </el-tab-pane>

      </el-tabs>
    </div>

    <div v-else class="create-project-view">
      <el-card shadow="never" class="create-card">
        <template #header>
          <div class="card-header">
            <span class="title-text">🚀 Apply for a New Project</span>
          </div>
        </template>

        <el-form :model="createForm" :rules="createRules" ref="createFormRef" label-position="top"
          class="interactive-form">
          <el-form-item label="Project Title" prop="projectTitle">
            <el-input v-model="createForm.projectTitle" placeholder="Enter your dissertation or project name" />
          </el-form-item>

          <el-form-item label="Select Your Supervisor" prop="supervisorId">
            <el-select v-model="createForm.supervisorId" placeholder="Choose a supervisor" style="width: 100%">
              <el-option v-for="s in supervisorList" :key="s.userId" :label="s.name" :value="s.userId" />
            </el-select>
          </el-form-item>

          <el-form-item label="Initial Description" prop="description">
            <el-input v-model="createForm.description" type="textarea" :rows="5"
              placeholder="Describe what you plan to do..." />
          </el-form-item>

          <div style="text-align: right; margin-top: 20px;">
            <el-button @click="resetForm">Reset</el-button>
            <el-button type="primary" :loading="submitting" @click="handleCreate">
              Confirm Application
            </el-button>
          </div>
        </el-form>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Document, Memo, Link, ChatDotRound, DataLine } from '@element-plus/icons-vue'
import request from '../../../api/request'
import { ElMessage } from 'element-plus'

const emit = defineEmits(['switchView', 'open-chat'])

// --- 基础状态 ---
const hasProject = ref(true)
const loading = ref(false)
const submitting = ref(false)
const activeTab = ref('details') // 默认激活的 Tab
const projectInfo = ref<any>({})
const progressList = ref<any[]>([])
const supervisorList = ref<any[]>([])

// --- Benchmark 状态 ---
const benchmarkList = ref<any[]>([])
const benchmarkLoading = ref(false)

// --- 表单状态 ---
const createFormRef = ref()
const createForm = ref({
  projectTitle: '',
  supervisorId: null,
  description: '',
  status: 'IN_PROGRESS'
})

const createRules = {
  projectTitle: [{ required: true, message: 'Title is required', trigger: 'blur' }],
  supervisorId: [{ required: true, message: 'Please select a supervisor', trigger: 'change' }],
  description: [{ required: true, message: 'Please provide a description', trigger: 'blur' }]
}

// ================= 方法 =================

// 点击 Chat 按钮跳转聊天
const handleChatWithSupervisor = () => {
  if (!projectInfo.value.supervisorId) {
    ElMessage.error('Supervisor info not found')
    return
  }
  emit('open-chat', {
    id: projectInfo.value.supervisorId,
    name: projectInfo.value.supervisorName
  })
}

// 获取项目详情及进度
const fetchData = async () => {
  loading.value = true
  try {
    const res: any = await request.get('/student/projects/my')
    if (res.code === 200 && res.data) {
      projectInfo.value = res.data
      hasProject.value = true

      // 获取原有的进度日志
      if (res.data.projectId) {
        const logRes: any = await request.get(`/student/projects/${res.data.projectId}/progress`)
        if (logRes.code === 200) progressList.value = logRes.data

        // 加载 15 阶段 Benchmark
        fetchBenchmarks()
      }
    } else {
      hasProject.value = false
      fetchSupervisors()
    }
  } catch (error) {
    hasProject.value = false
    fetchSupervisors()
  } finally {
    loading.value = false
  }
}

// 获取 Benchmark 列表
const fetchBenchmarks = async () => {
  benchmarkLoading.value = true
  try {
    const res: any = await request.get('/student/projects/benchmarks')
    if (res.code === 200) {
      benchmarkList.value = res.data
    }
  } catch (error) {
    ElMessage.error('Failed to load benchmarks')
  } finally {
    benchmarkLoading.value = false
  }
}

// 上传 Benchmark 文件
const handleBenchmarkUpload = async (param: any, stageIndex: number) => {
  const formData = new FormData()
  formData.append('file', param.file)
  formData.append('stageIndex', stageIndex.toString())

  try {
    const res: any = await request.post('/student/projects/benchmarks/submit', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    if (res.code === 200) {
      ElMessage.success('Benchmark submitted successfully!')
      fetchBenchmarks() // 刷新列表状态
    } else {
      ElMessage.error(res.msg || 'Upload failed')
    }
  } catch (error) {
    ElMessage.error('Upload failed due to network or server error')
  }
}

// 获取时间轴节点的颜色
const getBenchmarkNodeColor = (item: any) => {
  if (item.hasSubmitted) return 'success'
  if (item.isOverdue) return 'danger'
  return 'primary'
}

const fetchSupervisors = async () => {
  try {
    const res: any = await request.get('/student/projects/supervisors')
    if (res.code === 200) supervisorList.value = res.data
  } catch (e) {
    console.error("Failed to load supervisors")
  }
}

const handleCreate = async () => {
  if (!createFormRef.value) return
  await createFormRef.value.validate(async (valid: boolean) => {
    if (valid) {
      submitting.value = true
      try {
        const res: any = await request.post('/student/projects/create', createForm.value)
        if (res.code === 200) {
          ElMessage.success('Application submitted!')
          fetchData()
        }
      } catch (e) {
        ElMessage.error('Submission failed')
      } finally {
        submitting.value = false
      }
    }
  })
}

const resetForm = () => createFormRef.value?.resetFields()

const getStatusType = (status: string) => {
  const map: any = { 'COMPLETED': 'success', 'IN_PROGRESS': 'warning', 'PENDING': 'info' }
  return map[status] || 'info'
}

const formatDate = (dateStr: string) => dateStr ? new Date(dateStr).toLocaleString() : ''

onMounted(fetchData)
</script>

<style scoped>
.my-project-page-wrapper {
  padding: 20px;
  display: block;
  clear: both;
  margin-top: 10px;
}

.interactive-form {
  -webkit-app-region: no-drag;
  user-select: text !important;
}

:deep(.el-input__inner),
:deep(.el-textarea__inner) {
  cursor: text !important;
  -webkit-app-region: no-drag;
}

.create-project-view {
  max-width: 800px;
  margin: 0 auto;
}

.create-card {
  border-top: 4px solid #409eff;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.title-text {
  font-size: 16px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.highlight-title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

.description-content {
  margin: 0;
  color: #606266;
  line-height: 1.6;
  white-space: pre-wrap;
}

:deep(.el-descriptions__label) {
  width: 140px;
  background-color: #f9fafc !important;
  font-weight: bold;
}

/* --- 新增 Benchmark 样式 --- */
.project-tabs {
  margin-top: 10px;
}

.benchmark-container {
  padding: 10px 20px;
}

.benchmark-card {
  transition: all 0.3s ease;
}

.benchmark-card.is-overdue {
  border-left: 4px solid #f56c6c;
}

.benchmark-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.stage-title {
  font-size: 15px;
  color: #303133;
}

.benchmark-body {
  margin-bottom: 15px;
}

.file-link-p {
  margin: 0 0 10px 0;
  display: flex;
  align-items: center;
  gap: 5px;
}

.supervisor-comment {
  background-color: #f0f9eb;
  color: #67c23a;
  padding: 10px;
  border-radius: 4px;
  font-size: 14px;
  display: flex;
  align-items: flex-start;
}
</style>