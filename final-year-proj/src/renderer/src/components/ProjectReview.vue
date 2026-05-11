<template>
  <div class="review-detail-container" v-loading="loading">
    <el-page-header @back="$emit('back')" class="custom-header">
      <template #content>
        <span class="header-main"> {{ project?.projectTitle || 'Project Detail' }} </span>
        <span class="sub-title">
          (Student: {{ project?.studentName || 'Unknown' }} | ID: {{ project?.projectId || project?.id || 'N/A' }})
        </span>
      </template>
    </el-page-header>

    <div class="main-content-layout">
      <el-tabs v-model="activeTab" class="fixed-tabs">

        <el-tab-pane label="Progress Benchmarks" name="benchmarks">
          <el-card shadow="never" class="full-size-card">
            <template #header>
              <div class="card-header">
                <span><el-icon>
                    <TrendCharts />
                  </el-icon> 15-Stage Assessment</span>
                <el-button size="small" @click="fetchBenchmarks" :icon="Refresh">Refresh</el-button>
              </div>
            </template>

            <el-table :data="benchmarkList" border stripe style="width: 100%">
              <el-table-column prop="stageIndex" label="Stage" width="70" align="center" />
              <el-table-column prop="title" label="Benchmark Title" min-width="180" />

              <el-table-column label="Deadline" width="110">
                <template #default="scope">
                  <!-- 同样改用 isExpired 判断 -->
                  <span
                    :class="{ 'text-danger': isExpired(scope.row.deadline) && !scope.row.hasSubmitted && scope.row.needFile }">
                    {{ scope.row.deadline }}
                  </span>
                </template>
              </el-table-column>

              <el-table-column label="Status" width="100" align="center">
                <template #default="scope">
                  <!-- 这里加个变量定义更清晰 -->
                  <el-tag :type="getBenchmarkStatusTag(scope.row)" effect="dark">
                    <template v-if="scope.row.needFile">
                      {{ scope.row.hasSubmitted ? 'Submitted' : (isExpired(scope.row.deadline) ? 'Overdue' : 'Pending')
                      }}
                    </template>
                    <template v-else>
                      <!-- 无需交文件逻辑 -->
                      {{ isExpired(scope.row.deadline) ? 'Pass' : 'Pending' }}
                    </template>
                  </el-tag>
                </template>
              </el-table-column>

              <el-table-column label="Submission" min-width="140">
                <template #default="scope">
                  <div v-if="scope.row.hasSubmitted">
                    <el-link type="primary" :href="scope.row.fileUrl" target="_blank" :icon="Link">
                      {{ scope.row.fileName }}
                    </el-link>
                    <div class="submit-time">{{ formatDate(scope.row.submitTime) }}</div>
                  </div>
                  <div v-else>
                    <!-- 如果不需要交文件且已过期 -->
                    <span v-if="!scope.row.needFile && scope.row.isOverdue" class="text-pass">
                      Event Completed
                    </span>
                    <!-- 如果需要交文件但没交 -->
                    <span v-else class="text-placeholder">
                      {{ scope.row.needFile ? 'No submission' : 'Not required' }}
                    </span>
                  </div>
                </template>
              </el-table-column>

              <el-table-column label="Supervisor Feedback" min-width="180">
                <template #default="scope">
                  <div class="comment-text" v-if="scope.row.comment">
                    {{ scope.row.comment }}
                  </div>
                  <el-button type="primary" size="small" link :icon="Edit" @click="openCommentDialog(scope.row)">
                    {{ scope.row.comment ? 'Edit Feedback' : 'Add Feedback' }}
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-tab-pane>

        <el-tab-pane label="Submission History" name="history">
          <el-card shadow="never" class="full-size-card">
            <el-timeline v-if="logs.length > 0" class="wide-timeline">
              <el-timeline-item v-for="log in logs" :key="log.id" :timestamp="formatDate(log.createdAt)" placement="top"
                type="primary">
                <el-card shadow="hover" class="log-item-card">
                  <div class="log-content-wrapper">
                    <h4 class="log-desc">{{ log.description }}</h4>

                    <div class="log-links">
                      <el-space wrap>
                        <!-- 修正为 log.commitLink -->
                        <el-link v-if="log.commitLink" type="primary" :href="log.commitLink" target="_blank"
                          :underline="false">
                          <el-button size="small" type="primary" plain :icon="Link">View GitHub Commit</el-button>
                        </el-link>
                        <el-link v-if="log.fileUrl" type="success" :href="log.fileUrl" target="_blank"
                          :underline="false">
                          <el-button size="small" type="success" plain :icon="Document">View Attachment</el-button>
                        </el-link>
                      </el-space>
                    </div>
                  </div>
                </el-card>
              </el-timeline-item>
            </el-timeline>
            <el-empty v-else description="No progress logs available." />
          </el-card>
        </el-tab-pane>
      </el-tabs>
    </div>

    <el-dialog v-model="commentDialogVisible" title="Benchmark Feedback" width="550px" destroy-on-close>
      <div v-if="selectedStage" class="dialog-info">
        <p><strong>Stage {{ selectedStage.stageIndex }}:</strong> {{ selectedStage.title }}</p>
      </div>

      <!-- --- 新增：快捷评语区域 --- -->
      <div class="template-container">
        <div class="template-label">Quick Templates:</div>
        <div class="template-tags">
          <el-tag v-for="item in FEEDBACK_TEMPLATES" :key="item.label" class="feedback-tag" effect="plain" round
            @click="appendTemplate(item.text)">
            {{ item.label }}
          </el-tag>
        </div>
      </div>

      <el-input v-model="commentForm.supervisorComment" type="textarea" :rows="6"
        placeholder="Enter your feedback here..." />

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="commentDialogVisible = false">Cancel</el-button>
          <el-button type="primary" :loading="commentSubmitting" @click="submitComment">
            Save Feedback
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Link, Edit, Refresh, TrendCharts, Document } from '@element-plus/icons-vue'
import request from '../../../api/request'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs' // 确保已经安装，没有就执行 npm install dayjs

const props = defineProps<{ project: any }>()
const activeTab = ref('benchmarks')
const loading = ref(false)
const logs = ref<any[]>([])

const benchmarkList = ref([])
const commentDialogVisible = ref(false)
const commentSubmitting = ref(false)
const selectedStage = ref<any>(null)
const commentForm = ref({
  projectId: null,
  stageIndex: null,
  supervisorComment: ''
})

const formatDate = (dateStr: any) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString()
}

// 判断是否过期的辅助函数
const isExpired = (deadline: string) => {
  return deadline ? dayjs(deadline).isBefore(dayjs(), 'day') : false
}

// 修改标签颜色函数
const getBenchmarkStatusTag = (item: any) => {
  const overdue = isExpired(item.deadline) // 前端实时计算过期

  if (item.needFile) {
    if (item.hasSubmitted) return 'success'
    if (overdue) return 'danger'
    return 'info'
  } else {
    // 无需交文件：过期了就是绿色(Pass)，没过期是灰色(Pending)
    return overdue ? 'success' : 'info'
  }
}

// 获取版本日志：增加空值校验
const fetchProgress = async () => {
  const pId = props.project?.projectId || props.project?.id
  if (!pId) return // 极其重要：如果没拿到ID直接退出，避免崩溃

  try {
    const res: any = await request.get(`/supervisor/projects/${pId}/progress`)
    if (res.code === 200) logs.value = res.data
  } catch (error) {
    console.error('Failed to load logs')
  }
}

// 获取 15 阶段 Benchmark 状态：增加空值校验
const fetchBenchmarks = async () => {
  const pId = props.project?.projectId || props.project?.id
  if (!pId) return // 极其重要

  loading.value = true
  try {
    const res: any = await request.get(`/supervisor/projects/benchmarks/${pId}`)
    if (res.code === 200) {
      benchmarkList.value = res.data
    }
  } catch (error) {
    ElMessage.error('Failed to load benchmark stages')
  } finally {
    loading.value = false
  }
}

// 打开评价弹窗
const openCommentDialog = (row: any) => {
  const pId = props.project?.projectId || props.project?.id
  selectedStage.value = row
  commentForm.value = {
    projectId: pId,
    stageIndex: row.stageIndex,
    supervisorComment: row.comment || ''
  }
  commentDialogVisible.value = true
}

// 提交评价
const submitComment = async () => {
  if (!commentForm.value.supervisorComment.trim()) {
    ElMessage.warning('Please enter some feedback.')
    return
  }

  commentSubmitting.value = true
  try {
    const res: any = await request.post('/supervisor/projects/benchmarks/comment', commentForm.value)
    if (res.code === 200) {
      ElMessage.success('Feedback saved successfully')
      commentDialogVisible.value = false
      fetchBenchmarks()
    }
  } catch (error) {
    ElMessage.error('Failed to save feedback')
  } finally {
    commentSubmitting.value = false
  }
}

// 预设的快捷评语
const FEEDBACK_TEMPLATES = [
  { label: '✅ Approved', text: 'Well done. The submission meets all requirements. Proceed to the next stage.' },
  { label: '📚 Lit Review', text: 'Good progress, but please expand your literature review with more recent academic sources.' },
  { label: '📊 Gantt Chart', text: 'Please ensure your Gantt chart is updated to reflect the current project timeline.' },
  { label: '💻 Code Quality', text: 'The implementation is solid. Please ensure you add enough comments to your source code.' },
  { label: '📝 Formatting', text: 'Please check the report formatting and ensure all citations follow the required style (IEEE/Harvard).' },
  { label: '⚠️ Revise', text: 'Some sections need more detail. Please revise based on our last meeting and re-upload.' }
]

// 快捷追加评语的方法
const appendTemplate = (text: string) => {
  if (commentForm.value.supervisorComment) {
    // 如果已有内容，换行追加
    commentForm.value.supervisorComment += '\n' + text;
  } else {
    commentForm.value.supervisorComment = text;
  }
}

onMounted(() => {
  // 即使此处触发，由于上面的 pId 校验，也不会导致 undefined 报错
  fetchProgress()
  fetchBenchmarks()
})
</script>

<style scoped>
/* 核心修正 1：外层容器强制占满，不留收缩空间 */
.review-detail-container {
  width: 100%;
  padding: 20px;
  background-color: #fff;
  min-height: 100%;
  /* 修改这里，或者直接删掉这行 */
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.custom-header {
  margin-bottom: 20px;
}

.main-content-layout {
  width: 100%;
  flex: 1;
}

/* 核心修正 2：强制 Tabs 组件及其 Pane 100% 宽度 */
.fixed-tabs {
  width: 100% !important;
}

:deep(.el-tabs__content) {
  width: 100%;
}

:deep(.el-tab-pane) {
  width: 100%;
}

.full-size-card {
  width: 100%;
  border: none;
  box-sizing: border-box;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-main {
  font-weight: bold;
  font-size: 18px;
}

.sub-title {
  font-size: 13px;
  color: #909399;
  margin-left: 10px;
}

.wide-timeline {
  padding-left: 10px;
}

.log-item-card {
  margin-bottom: 5px;
  width: 100%;
  /* 防止卡片向内收缩 */
}

.log-content-wrapper {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.log-desc {
  margin: 0;
  line-height: 1.5;
  color: #303133;
}

.log-links {
  border-top: 1px dashed #ebeef5;
  padding-top: 10px;
}

.submit-time {
  font-size: 11px;
  color: #909399;
  margin-top: 4px;
}

.comment-text {
  font-size: 13px;
  color: #606266;
  background: #fdf6ec;
  padding: 8px;
  border-radius: 4px;
  margin-bottom: 5px;
  border-left: 3px solid #e6a23c;
}

.text-danger {
  color: #f56c6c;
  font-weight: bold;
}

.text-placeholder {
  color: #c0c4cc;
  font-style: italic;
}

.dialog-info {
  background: #f4f4f5;
  padding: 10px;
  border-radius: 4px;
  margin-bottom: 15px;
}

.dialog-info p {
  margin: 5px 0;
  font-size: 14px;
}
</style>