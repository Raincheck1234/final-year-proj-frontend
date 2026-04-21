<template>
  <div class="dashboard-wrapper">
    <el-container class="full-height">
      <el-aside width="240px" class="aside-container">
        <div class="logo-container">
          <h3 class="logo-text">FYP MANAGER</h3>
        </div>

        <div class="sidebar-content">
          <el-menu active-text-color="#409EFF" background-color="#304156" text-color="#bfcbd9" class="sidebar-menu"
            :default-active="activeMenu">
            <template v-if="userRole === 'STAFF'">
              <el-menu-item index="1" @click="handleMenuClick('studentList', '1')">
                <el-icon>
                  <User />
                </el-icon>
                <span>My Advisees</span>
              </el-menu-item>
            </template>

            <template v-if="userRole === 'STUDENT'">
              <el-menu-item index="3" @click="handleMenuClick('myProject', '3')">
                <el-icon>
                  <Document />
                </el-icon>
                <span>My Project</span>
              </el-menu-item>
              <el-menu-item index="4" @click="handleMenuClick('upload', '4')">
                <el-icon>
                  <Upload />
                </el-icon>
                <span>Submit Files</span>
              </el-menu-item>
            </template>
          </el-menu>

          <div class="logout-wrapper">
            <el-menu background-color="#304156" text-color="#bfcbd9" class="logout-menu">
              <el-menu-item index="9" @click="handleLogout">
                <el-icon>
                  <SwitchButton />
                </el-icon>
                <span>Logout</span>
              </el-menu-item>
            </el-menu>
          </div>
        </div>
      </el-aside>

      <el-container class="content-container">
        <el-header class="dashboard-header">
          <div class="header-left">
            <el-breadcrumb separator="/">
              <el-breadcrumb-item>Dashboard</el-breadcrumb-item>
              <el-breadcrumb-item>{{ currentViewLabel }}</el-breadcrumb-item>
            </el-breadcrumb>
          </div>
          <div class="header-right">
            <span class="user-welcome">
              Welcome, <el-tag size="small" effect="dark">{{ userRole }}</el-tag>
              <span class="uid"> (ID: {{ userId }})</span>
            </span>
          </div>
        </el-header>

        <el-main class="dashboard-main">
          <div class="view-content-wrapper">
            <div v-if="userRole === 'STUDENT'">
              <div v-if="currentView === 'myProject'">
                <MyProject @switchView="handleSwitchView" @open-chat="onHandleChat" />
              </div>
              <div v-else-if="currentView === 'upload'">
                <UploadPanel @success="currentView = 'myProject'" />
              </div>
            </div>

            <div v-else-if="userRole === 'STAFF'">
              <div v-if="currentView === 'studentList'">
                <StudentList @viewReview="handleOpenReview" @open-chat="onHandleChat" />
              </div>
              <div v-else-if="currentView === 'reviewDetail'">
                <ProjectReview :project="selectedProject" @back="currentView = 'studentList'" />
              </div>
            </div>

            <div v-if="currentView === 'default'"><el-empty description="Please select an option" /></div>
          </div>
        </el-main>
      </el-container>
    </el-container>

    <ChatDrawer ref="chatDrawerRef" :current-user-id="userId" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { jwtDecode } from "jwt-decode";
import { User, Document, Upload, SwitchButton } from '@element-plus/icons-vue';

// 组件导入
import MyProject from '../components/MyProject.vue';
import UploadPanel from '../components/UploadPanel.vue';
import StudentList from '../components/StudentList.vue';
import ProjectReview from '../components/ProjectReview.vue';
import ChatDrawer from '../components/ChatDrawer.vue'; // 确保路径正确

const router = useRouter();
const userRole = ref('');
const userId = ref<number | null>(null);
const currentView = ref('default');
const activeMenu = ref('1');
const selectedProject = ref(null);

// ChatDrawer 的引用
const chatDrawerRef = ref<any>(null);

const currentViewLabel = computed(() => {
  const maps = { 'myProject': 'My Project', 'upload': 'Submission', 'studentList': 'Students', 'reviewDetail': 'Review' };
  return maps[currentView.value] || 'Home';
});

onMounted(() => {
  const token = localStorage.getItem('token');
  if (token) {
    try {
      const decoded: any = jwtDecode(token);
      userRole.value = decoded.role;
      userId.value = decoded.userId;
      if (userRole.value === 'STUDENT') { currentView.value = 'myProject'; activeMenu.value = '3'; }
      else if (userRole.value === 'STAFF') { currentView.value = 'studentList'; activeMenu.value = '1'; }
    } catch (e) { router.push('/'); }
  } else { router.push('/'); }
});

// 处理菜单切换
const handleMenuClick = (view: string, index: string) => {
  currentView.value = view;
  activeMenu.value = index;
};

// 核心：打开聊天窗的方法
const onHandleChat = (data: { id: number, name: string }) => {
  if (chatDrawerRef.value) {
    chatDrawerRef.value.openChat(data.id, data.name);
  }
};

const handleOpenReview = (projectData: any) => {
  selectedProject.value = projectData;
  currentView.value = 'reviewDetail';
};

const handleSwitchView = (view: string) => {
  currentView.value = view;
  activeMenu.value = (view === 'upload' ? '4' : '3');
};

const handleLogout = () => {
  localStorage.removeItem('token');
  router.push('/');
};
</script>

<style scoped>
/* 保持你原有的 CSS 不变，重点是 -webkit-app-region 的处理 */
.dashboard-wrapper {
  height: 100vh;
  width: 100%;
  overflow: hidden;
  background-color: #f0f2f5;
}

.full-height {
  height: 100%;
}

.aside-container {
  background-color: #304156;
  display: flex;
  flex-direction: column;
  -webkit-app-region: no-drag;
}

.logo-container {
  height: 60px;
  background: #2b2f3a;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.logo-text {
  color: #fff;
  margin: 0;
}

.sidebar-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sidebar-menu {
  border-right: none;
}

.logout-wrapper {
  margin-top: auto;
  padding-bottom: 20px;
}

.dashboard-header {
  height: 60px;
  background-color: #fff;
  border-bottom: 1px solid #e6e6e6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  -webkit-app-region: drag;
}

.header-left,
.header-right {
  -webkit-app-region: no-drag;
}

.dashboard-main {
  flex: 1;
  background-color: #f0f2f5;
  padding: 24px;
  overflow-y: auto;
  -webkit-app-region: no-drag !important;
}

.view-content-wrapper {
  display: block;
  width: 100%;
  clear: both;
}

:deep(input),
:deep(textarea) {
  cursor: text !important;
}
</style>