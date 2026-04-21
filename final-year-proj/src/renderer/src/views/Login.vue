<template>
  <div class="login-container">
    <el-card class="login-card">
      <h2 style="text-align: center; margin-bottom: 20px;">FYP Management System</h2>
      
      <el-form :model="loginData" size="large">
        <el-form-item>
          <el-input v-model="loginData.email" placeholder="Email" clearable />
        </el-form-item>
        
        <el-form-item>
          <el-input v-model="loginData.password" type="password" placeholder="Password" show-password />
        </el-form-item>
        
        <!-- 👇 这里改成了 Flex 布局，两个按钮并排 -->
        <div class="button-group">
          <el-button type="primary" @click="handleLogin" style="flex: 1">Login</el-button>
          <el-button @click="router.push('/register')" style="flex: 1">Register</el-button>
        </div>
      </el-form>
      
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus'; // 使用优雅的弹窗替代 alert
import request from '../../../api/request'; 

const router = useRouter();

const loginData = ref({ 
  email: '', 
  password: '' 
});

const handleLogin = async () => {
  if (!loginData.value.email || !loginData.value.password) {
    ElMessage.warning("Please enter email and password");
    return;
  }

  try {
    const res: any = await request.post('/auth/login', {
      email: loginData.value.email,
      password: loginData.value.password
    });

    if (res.code === 200) {
      localStorage.setItem('token', res.data);
      ElMessage.success("Login Success!");
      router.push('/dashboard');
    } else {
      ElMessage.error("Login Failed: " + (res.msg || "Invalid credentials"));
    }
  } catch (error: any) {
    console.error("Connection Error:", error);
    ElMessage.error("Cannot connect to server. Please check your backend.");
  }
};
</script>

<style scoped>
/* 补充居中样式，让页面看起来更现代 */
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background-color: #f0f2f5;
}

.login-card {
  width: 400px;
  padding: 30px 20px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.button-group {
  display: flex;
  gap: 15px;
  margin-top: 10px;
  width: 100%;
}
</style>