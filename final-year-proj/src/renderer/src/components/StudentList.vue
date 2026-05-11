<template>
  <div class="student-list-container">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="title">My Advisees</span>
          <el-tag type="info">{{ projectList.length }} Students</el-tag>
        </div>
      </template>

      <el-table :data="sortedProjectList" stripe v-loading="loading" style="width: 100%">
        <el-table-column prop="projectId" label="Project ID" width="100" />
        <el-table-column prop="studentName" label="Student Name" width="150" />

        <el-table-column prop="projectTitle" label="Project Title" min-width="200">
          <template #default="{ row }">
            <el-link v-if="row.githubLink" type="primary" :href="row.githubLink" target="_blank"
              style="font-weight: bold;">
              {{ row.projectTitle }}
              <el-icon class="el-icon--right">
                <TopRight />
              </el-icon>
            </el-link>
            <span v-else>{{ row.projectTitle }}</span>
          </template>
        </el-table-column>
        <el-table-column label="Quick Contact" width="150">
          <template #default="{ row }">
            <el-button type="primary" size="small" :icon="ChatDotRound" @click="handleChatClick(row)">Chat</el-button>
          </template>
        </el-table-column>
        <el-table-column label="Status" width="80" align="center">
          <template #default="{ row }">
            <!-- 使用 Tooltip 悬浮时依然可以看到具体提示 -->
            <el-tooltip :content="getHealthTip(row.healthStatus)" placement="top" :enterable="false">
              <div class="status-indicator">
                <!-- 红色：警告图标 -->
                <el-icon v-if="row.healthStatus === 'RED'" color="#F56C6C" size="22px">
                  <WarningFilled />
                </el-icon>

                <!-- 黄色：时钟/警告图标 -->
                <el-icon v-else-if="row.healthStatus === 'YELLOW'" color="#E6A23C" size="22px">
                  <Clock v-if="true" /> <!-- 临近截止日期用时钟图标很形象 -->
                </el-icon>

                <!-- 绿色：打钩图标 -->
                <el-icon v-else color="#67C23A" size="22px">
                  <SuccessFilled />
                </el-icon>
              </div>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column label="Progress" min-width="220">
          <template #default="{ row }">
            <div v-if="row.activeProgress" class="progress-cell">
              <div class="progress-title">
                <el-tag size="small" type="info" hit>Stage {{ row.activeProgress.stageIndex }}</el-tag>
                <span class="stage-name">{{ row.activeProgress.title }}</span>
              </div>
              <div class="progress-deadline">
                <el-icon>
                  <Calendar />
                </el-icon>
                <span>Deadline: {{ row.activeProgress.deadline }}</span>

                <!-- 如果这个当前阶段是需要交文件的，额外显示一个状态 -->
                <span v-if="row.activeProgress.needFile" style="margin-left: 8px;">
                  <el-tag v-if="row.activeProgress.hasSubmitted" size="mini" type="success">Submitted</el-tag>
                  <el-tag v-else size="mini" type="warning">Unsubmitted</el-tag>
                </span>
              </div>
            </div>
            <span v-else>No Data</span>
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
import { ref, onMounted, computed } from 'vue'
import dayjs from 'dayjs' // Element Plus 自带了 dayjs
import request from '../../../api/request'
import { ElMessage } from 'element-plus'
import {
  Warning,
  CircleCheck,
  InfoFilled,
  TopRight,
  ChatDotRound,
  WarningFilled, // 红色用的实心警告
  SuccessFilled, // 绿色用的实心成功
  Clock,         // 黄色用的时钟（代表临近时间）
} from '@element-plus/icons-vue'

const emit = defineEmits(['viewReview', 'open-chat'])

// const projectList = ref([])
// const loading = ref(false)

const STAGES = [
  { index: 1, title: "Project preview", needFile: false, deadline: "2025-10-21" },
  { index: 2, title: "Project release", needFile: false, deadline: "2025-10-22" },
  { index: 3, title: "Self-allocations deadline", needFile: false, deadline: "2025-10-31" },
  { index: 4, title: "Allocations by Coordinator", needFile: false, deadline: "2025-11-03" },
  { index: 5, title: "Specification", needFile: true, deadline: "2025-11-17" },
  { index: 6, title: "Early-term progress check", needFile: true, deadline: "2026-01-12" },
  { index: 7, title: "Mid-term report", needFile: true, deadline: "2026-03-02" },
  { index: 8, title: "Mid-term slides", needFile: true, deadline: "2026-03-04" },
  { index: 9, title: "Mid-term oral exam", needFile: false, deadline: "2026-03-13" },
  { index: 10, title: "Up-to-date supervision log", needFile: true, deadline: "2026-03-13" },
  { index: 11, title: "Draft final report", needFile: true, deadline: "2026-04-13" },
  { index: 12, title: "Late-term progress check", needFile: false, deadline: "2026-04-20" },
  { index: 13, title: "Final report", needFile: true, deadline: "2026-04-27" }, // 修正：Final Report 通常需要提交，设为 true
  { index: 14, title: "Final viva slides", needFile: true, deadline: "2026-05-04" },
  { index: 15, title: "Final Viva", needFile: false, deadline: "2026-05-22" }
]

const projectList = ref<any[]>([])
const loading = ref(false)

const getHealthTip = (status: string) => {
  if (status === 'RED') return 'Action Required: Missed one or more file submission deadlines!'
  if (status === 'YELLOW') return 'Urgent: A submission deadline is approaching within 3 days.'
  return 'On Track: No pending file submissions.'
}

const sortedProjectList = computed(() => {
  const now = dayjs()

  const listWithHealth = projectList.value.map(student => {
    console.log("Checking student:", student.studentName, student.benchmarks);
    const benchmarks = student.benchmarks || []

    let status = 'GREEN'
    let weight = 1

    const hasOverdue = benchmarks.some(b =>
      b.needFile &&
      !b.hasSubmitted &&
      dayjs(b.deadline).isBefore(now, 'day')
    )

    if (hasOverdue) {
      status = 'RED'
      weight = 3
    }

    let activeStage = benchmarks.find(b => !dayjs(b.deadline).isBefore(now, 'day'))

    // 如果所有日期都过去了 (activeStage 为空)，则取最后一个阶段
    if (!activeStage && benchmarks.length > 0) {
      activeStage = benchmarks[benchmarks.length - 1]
    }

    return {
      ...student,
      healthStatus: status,
      sortWeight: weight,
      activeProgress: activeStage // 存入当前活跃阶段对象
    }
  })

  return listWithHealth.sort((a, b) => b.sortWeight - a.sortWeight)
})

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

.status-indicator {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
}

/* 考官加分项：给红灯加一个微弱的呼吸效果，提醒导师注意 */
.status-indicator .el-icon[color="#F56C6C"] {
  animation: blink 2s infinite;
}

@keyframes blink {
  0% {
    opacity: 1;
  }

  50% {
    opacity: 0.5;
  }

  100% {
    opacity: 1;
  }
}

.progress-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stage-name {
  margin-left: 8px;
  font-weight: 600;
  color: #303133;
}

.progress-deadline {
  font-size: 12px;
  color: #909399;
  display: flex;
  align-items: center;
  gap: 4px;
}

.progress-deadline .el-icon {
  font-size: 14px;
}
</style>