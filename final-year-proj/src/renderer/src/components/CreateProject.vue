<template>
  <div class="create-project-container">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="title">Apply for a New Project</span>
        </div>
      </template>

      <el-form :model="form" :rules="rules" ref="formRef" label-position="top">
        <el-form-item label="Project Title" prop="projectTitle">
          <el-input v-model="form.projectTitle" placeholder="Enter your research or project title" />
        </el-form-item>

        <el-form-item label="Supervisor" prop="supervisorId">
          <el-select v-model="form.supervisorId" placeholder="Select a supervisor" style="width: 100%">
            <el-option 
              v-for="item in supervisors" 
              :key="item.userId" 
              :label="item.name" 
              :value="item.userId" 
            />
          </el-select>
        </el-form-item>

        <el-form-item label="Project Description" prop="description">
          <el-input 
            v-model="form.description" 
            type="textarea" 
            :rows="6" 
            placeholder="Briefly describe your project objectives and plan..." 
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="submitForm">Submit Application</el-button>
          <el-button @click="resetForm">Reset</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import request from '../../../api/request'
import { ElMessage } from 'element-plus'

const emit = defineEmits(['created'])
const formRef = ref()
const submitting = ref(false)
const supervisors = ref([]) // 用于存储导师列表

const form = ref({
  projectTitle: '',
  supervisorId: null,
  description: '',
  status: 'PENDING' // 初始状态
})

const rules = {
  projectTitle: [{ required: true, message: 'Please enter title', trigger: 'blur' }],
  supervisorId: [{ required: true, message: 'Please select a supervisor', trigger: 'change' }],
  description: [{ required: true, message: 'Please enter description', trigger: 'blur' }]
}

// 获取导师列表供学生选择
const fetchSupervisors = async () => {
  try {
    // 假设后端有一个获取所有导师的接口
    const res: any = await request.get('/auth/supervisors') 
    if (res.code === 200) supervisors.value = res.data
  } catch (e) {
    console.error("Failed to load supervisors")
  }
}

const submitForm = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true
      try {
        const res: any = await request.post('/student/projects/create', form.value)
        if (res.code === 200) {
          ElMessage.success('Application submitted successfully!')
          emit('created') // 通知父组件刷新状态
        } else {
          ElMessage.error(res.msg || 'Submission failed')
        }
      } catch (error) {
        ElMessage.error('Network error')
      } finally {
        submitting.value = false
      }
    }
  })
}

const resetForm = () => formRef.value.resetFields()

onMounted(fetchSupervisors)
</script>

<style scoped>
.create-project-container {
  max-width: 800px;
  margin: 0 auto;
}
.title {
  font-weight: bold;
  font-size: 18px;
}
</style>