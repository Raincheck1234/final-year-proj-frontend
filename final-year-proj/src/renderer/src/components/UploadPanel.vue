<template>
  <el-card class="upload-card" shadow="hover" v-loading="loadingProject">
    <template #header>
      <div class="card-header">
        <el-icon style="margin-right: 8px; vertical-align: middle;"><DocumentAdd /></el-icon>
        <span class="header-title">Submit Project Files</span>
      </div>
    </template>

    <el-form label-position="top" class="custom-form">
      <el-form-item label="File Version Description">
        <el-input 
          v-model="description" 
          type="textarea" 
          :rows="4"
          placeholder="Please describe the changes (e.g., Final Draft v1.0)" 
        />
      </el-form-item>

      <el-form-item label="Project Attachment">
        <el-upload
          class="compact-upload"
          drag
          action="#"
          :auto-upload="false"
          :on-change="handleFileChange"
          :limit="1"
        >
          <el-icon class="compact-upload-icon"><upload-filled /></el-icon>
          <div class="el-upload__text">Drop file here or <em>click to upload</em></div>
        </el-upload>
      </el-form-item>

      <div class="submit-wrapper">
        <el-button 
          type="success" 
          size="large" 
          :loading="uploading" 
          :disabled="!projectId"
          @click="submitUpload"
          class="submit-btn"
        >
          {{ projectId ? 'Confirm Submission' : 'Loading Project ID...' }}
        </el-button>
      </div>
    </el-form>
  </el-card>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { UploadFilled, DocumentAdd } from '@element-plus/icons-vue'
import request from '../../../api/request'
import { ElMessage } from 'element-plus' // 【修复1】必须导入，否则报错中断

const description = ref('')
const selectedFile = ref<any>(null)
const uploading = ref(false)
const loadingProject = ref(false)
const projectId = ref<number | null>(null) // 【关键】改为响应式变量

const emit = defineEmits(['success'])

// 【修复2】动态获取 Project ID 并处理字段名不一致
onMounted(async () => {
  loadingProject.value = true
  try {
    const res: any = await request.get('/student/projects/my')
    if (res.code === 200 && res.data) {
      // 兼容所有可能的主键字段名
      projectId.value = res.data.projectId || res.data.id || res.data.project_id
      console.log("UploadPanel initialized with ID:", projectId.value)
    } else {
      ElMessage.error('Could not find your project. Please ensure you are assigned to one.')
    }
  } catch (error) {
    console.error("Failed to get project ID:", error)
    ElMessage.error('Network Error: Failed to fetch project details.')
  } finally {
    loadingProject.value = false
  }
})

const handleFileChange = (uploadFile: any) => {
  selectedFile.value = uploadFile.raw || uploadFile
}

const submitUpload = async () => {
  // 【修复3】更严谨的拦截逻辑
  if (!projectId.value) {
    ElMessage.error('Project ID not found. Please refresh the page or contact support.')
    return
  }

  if (!selectedFile.value || !description.value) {
    ElMessage.warning('Please select a file and enter description')
    return
  }

  const formData = new FormData()
  formData.append('file', selectedFile.value)
  formData.append('description', description.value)

  uploading.value = true
  try {
    // 【修复4】使用动态路径
    const res: any = await request.post(`/student/projects/${projectId.value}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })

    if (res.code === 200) {
      ElMessage.success('File Uploaded Successfully!')
      description.value = ''
      selectedFile.value = null
      emit('success') // 成功后通过父组件 Dashboard 切换视图
    } else {
      ElMessage.error(res.msg || 'Upload failed')
    }
  } catch (error: any) {
    console.error("Upload error:", error)
    ElMessage.error('Server error or Timeout during upload')
  } finally {
    uploading.value = false // 【修复5】无论成败都要恢复按钮点击
  }
}
</script>