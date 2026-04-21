<template>
    <div class="login-container">
        <el-card class="login-card">
            <h2 style="text-align: center; margin-bottom: 20px;">Create an Account</h2>

            <el-form :model="regData" :rules="rules" ref="formRef" label-position="top">

                <el-form-item label="Full Name" prop="name">
                    <el-input v-model="regData.name" placeholder="Enter your full name" />
                </el-form-item>

                <el-form-item label="Email Address" prop="email">
                    <el-input v-model="regData.email" placeholder="example@qmul.ac.uk" />
                </el-form-item>

                <el-form-item label="Select Your Role" prop="role">
                    <el-radio-group v-model="regData.role">
                        <el-radio label="STUDENT">Student</el-radio>
                        <el-radio label="STAFF">Supervisor</el-radio>
                    </el-radio-group>
                </el-form-item>

                <el-form-item label="Password" prop="password">
                    <el-input v-model="regData.password" type="password" show-password placeholder="Enter password" />
                </el-form-item>

                <el-form-item label="Confirm Password" prop="confirmPassword">
                    <el-input v-model="regData.confirmPassword" type="password" show-password
                        placeholder="Confirm your password" />
                </el-form-item>

                <div style="display: flex; gap: 15px; margin-top: 30px;">
                    <el-button @click="$router.push('/')" style="flex: 1;">Back to Login</el-button>
                    <el-button type="success" :loading="loading" @click="handleRegister" style="flex: 1;">
                        Sign Up
                    </el-button>
                </div>

            </el-form>
        </el-card>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '../../../api/request'

const router = useRouter()
const formRef = ref()
const loading = ref(false)

const regData = ref({
    name: '',
    email: '',
    role: 'STUDENT', // 默认选中学生
    password: '',
    confirmPassword: ''
})

// 密码一致性校验规则
const validatePass2 = (rule: any, value: string, callback: any) => {
    if (value === '') {
        callback(new Error('Please input the password again'))
    } else if (value !== regData.value.password) {
        callback(new Error('Two inputs don\'t match!'))
    } else {
        callback()
    }
}

const rules = {
    name: [{ required: true, message: 'Please enter your name', trigger: 'blur' }],
    email: [
        { required: true, message: 'Please enter email address', trigger: 'blur' },
        { type: 'email', message: 'Please enter a valid email', trigger: 'blur' }
    ],
    role: [{ required: true, message: 'Please select a role', trigger: 'change' }],
    password: [{ required: true, message: 'Please input password', trigger: 'blur' }],
    confirmPassword: [{ required: true, validator: validatePass2, trigger: 'blur' }]
}

const handleRegister = async () => {
    if (!formRef.value) return

    await formRef.value.validate(async (valid: boolean) => {
        if (valid) {
            loading.value = true
            try {
                // 注意：后端 User 实体类中接收密码的字段名为 passwordHash
                const payload = {
                    name: regData.value.name,
                    email: regData.value.email,
                    role: regData.value.role,
                    passwordHash: regData.value.password
                }

                const res: any = await request.post('/auth/register', payload)

                if (res.code === 200) {
                    ElMessage.success('Registration successful! Please login.')
                    router.push('/') // 注册成功跳转回登录页
                } else {
                    ElMessage.error(res.msg || 'Registration failed')
                }
            } catch (error) {
                ElMessage.error('Network error. Cannot connect to server.')
            } finally {
                loading.value = false
            }
        }
    })
}
</script>

<style scoped>
.login-container {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100vh;
    background-color: #f0f2f5;
}

.login-card {
    width: 450px;
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}
</style>