<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">
        <el-icon><Warning /></el-icon>
        异常处理
        <el-badge
          v-if="exceptionStore.pendingRecords.length > 0"
          :value="exceptionStore.pendingRecords.length"
          type="danger"
          style="margin-left: 12px"
        />
      </h2>
      <el-button type="primary" :icon="Plus" @click="openCreateDialog">
        新建记录
      </el-button>
    </div>

    <div class="card-wrapper mb-20">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="异常类型">
          <el-select v-model="filterForm.type" placeholder="全部类型" clearable style="width: 140px">
            <el-option v-for="(label, key) in exceptionStore.typeLabels" :key="key" :label="label" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item label="处理状态">
          <el-select v-model="filterForm.status" placeholder="全部状态" clearable style="width: 140px">
            <el-option v-for="(label, key) in exceptionStore.statusLabels" :key="key" :label="label" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联项目">
          <el-select v-model="filterForm.eventId" placeholder="全部项目" clearable style="width: 220px">
            <el-option
              v-for="event in eventStore.events.filter(e => e.status !== 'draft')"
              :key="event.id"
              :label="event.name"
              :value="event.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
    </div>

    <div class="card-wrapper">
      <el-table :data="filteredRecords" stripe style="width: 100%">
        <el-table-column label="编号" width="100">
          <template #default="{ $index }">
            <span style="color: #909399; font-family: monospace">EX{{ String($index + 1).padStart(4, '0') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="getTypeTagType(row.type)" effect="dark">
              {{ getExceptionTypeLabel(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="eventName" label="关联项目" min-width="140" />
        <el-table-column prop="title" label="标题" min-width="180" show-overflow-tooltip />
        <el-table-column label="申请人" width="120">
          <template #default="{ row }">
            <div>{{ row.applicant }}</div>
            <div style="font-size: 12px; color: #909399">{{ row.applicantTeam }}</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getExceptionStatusType(row.status)">
              {{ getExceptionStatusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="申请时间" width="170">
          <template #default="{ row }">
            {{ formatTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="处理人" width="100">
          <template #default="{ row }">
            {{ row.handler || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetailDialog(row)">查看</el-button>
            <el-button
              v-if="row.status === 'pending'"
              link
              type="warning"
              @click="openHandleDialog(row)"
            >
              处理
            </el-button>
            <el-popconfirm title="确定要删除该记录吗？" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button link type="danger">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="createDialogVisible"
      title="新建异常记录"
      width="640px"
      destroy-on-close
    >
      <el-form :model="createForm" :rules="createRules" ref="createFormRef" label-width="100px">
        <el-form-item label="异常类型" prop="type">
          <el-radio-group v-model="createForm.type">
            <el-radio value="appeal">申诉</el-radio>
            <el-radio value="replay">重赛</el-radio>
            <el-radio value="correction">成绩更正</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="关联项目" prop="eventId">
          <el-select v-model="createForm.eventId" placeholder="请选择项目" style="width: 100%" @change="handleEventSelect">
            <el-option
              v-for="event in eventStore.events.filter(e => e.status !== 'draft')"
              :key="event.id"
              :label="event.name"
              :value="event.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="关联成绩" v-if="createForm.eventId">
          <el-select v-model="createForm.relatedScoreId" placeholder="可选择关联具体成绩记录（可选）" clearable style="width: 100%">
            <el-option
              v-for="score in relatedScores"
              :key="score.id"
              :label="`${getScoreLabel(score)}`"
              :value="score.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="标题" prop="title">
          <el-input v-model="createForm.title" placeholder="简要描述异常情况" />
        </el-form-item>
        <el-form-item label="详细描述" prop="description">
          <el-input
            v-model="createForm.description"
            type="textarea"
            :rows="4"
            placeholder="请详细说明异常情况，包括时间、地点、涉及人员等"
          />
        </el-form-item>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="申请人" prop="applicant">
              <el-input v-model="createForm.applicant" placeholder="申请人姓名" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属团队" prop="applicantTeam">
              <el-select v-model="createForm.applicantTeam" placeholder="选择学院/团队" filterable style="width: 100%">
                <el-option v-for="team in athleteStore.allTeams" :key="team" :label="team" :value="team" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="证据附件">
          <el-input v-model="createForm.evidence" type="textarea" :rows="2" placeholder="相关证据链接或描述（可选）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCreateForm">提交</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="detailDialogVisible" title="异常记录详情" width="640px" destroy-on-close>
      <div v-if="currentRecord" class="detail-content">
        <div class="detail-header">
          <el-tag :type="getTypeTagType(currentRecord.type)" effect="dark" size="large">
            {{ getExceptionTypeLabel(currentRecord.type) }}
          </el-tag>
          <el-tag :type="getExceptionStatusType(currentRecord.status)" size="large" style="margin-left: 8px">
            {{ getExceptionStatusLabel(currentRecord.status) }}
          </el-tag>
          <span style="margin-left: 12px; font-size: 13px; color: #909399">
            申请时间：{{ formatTime(currentRecord.createdAt) }}
          </span>
        </div>

        <el-descriptions :column="2" border style="margin-top: 16px">
          <el-descriptions-item label="关联项目">{{ currentRecord.eventName }}</el-descriptions-item>
          <el-descriptions-item label="标题">{{ currentRecord.title }}</el-descriptions-item>
          <el-descriptions-item label="申请人">{{ currentRecord.applicant }}</el-descriptions-item>
          <el-descriptions-item label="所属团队">{{ currentRecord.applicantTeam }}</el-descriptions-item>
          <el-descriptions-item label="详细描述" :span="2">
            <div style="white-space: pre-wrap">{{ currentRecord.description }}</div>
          </el-descriptions-item>
          <el-descriptions-item v-if="currentRecord.evidence" label="证据附件" :span="2">
            {{ currentRecord.evidence }}
          </el-descriptions-item>
          <el-descriptions-item v-if="currentRecord.handler" label="处理人">
            {{ currentRecord.handler }}
          </el-descriptions-item>
          <el-descriptions-item v-if="currentRecord.handledAt" label="处理时间">
            {{ formatTime(currentRecord.handledAt) }}
          </el-descriptions-item>
          <el-descriptions-item v-if="currentRecord.resolution" label="处理结果" :span="2">
            <div style="white-space: pre-wrap">{{ currentRecord.resolution }}</div>
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </el-dialog>

    <el-dialog v-model="handleDialogVisible" title="处理异常" width="560px" destroy-on-close>
      <el-form :model="handleForm" :rules="handleRules" ref="handleFormRef" label-width="100px">
        <el-form-item label="处理结果" prop="status">
          <el-radio-group v-model="handleForm.status">
            <el-radio value="approved">批准</el-radio>
            <el-radio value="rejected">驳回</el-radio>
            <el-radio value="resolved">已解决</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="处理人" prop="handler">
          <el-input v-model="handleForm.handler" placeholder="请输入处理人姓名" />
        </el-form-item>
        <el-form-item label="处理说明" prop="resolution">
          <el-input
            v-model="handleForm.resolution"
            type="textarea"
            :rows="4"
            placeholder="请详细说明处理方案和理由"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitHandleForm">确认处理</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Warning, Plus } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import { useExceptionStore } from '@/stores/exception'
import { useEventStore } from '@/stores/event'
import { useAthleteStore } from '@/stores/athlete'
import { useScoreStore } from '@/stores/score'
import type { ExceptionRecord, ExceptionType, ExceptionStatus, ScoreRecord } from '@/types'

const exceptionStore = useExceptionStore()
const eventStore = useEventStore()
const athleteStore = useAthleteStore()
const scoreStore = useScoreStore()

const filterForm = reactive<{
  type?: ExceptionType
  status?: ExceptionStatus
  eventId?: string
}>({})

const filteredRecords = computed(() => exceptionStore.filterRecords(filterForm))

function formatTime(iso: string) {
  return dayjs(iso).format('YYYY-MM-DD HH:mm:ss')
}

function getTypeTagType(type: ExceptionType) {
  const map: Record<ExceptionType, 'danger' | 'warning' | 'primary'> = {
    appeal: 'danger',
    replay: 'warning',
    correction: 'primary'
  }
  return map[type]
}

function getExceptionTypeLabel(type: ExceptionType) {
  return exceptionStore.typeLabels[type]
}
function getExceptionStatusLabel(status: ExceptionStatus) {
  return exceptionStore.statusLabels[status]
}
function getExceptionStatusType(status: ExceptionStatus) {
  return exceptionStore.statusTypeMap[status]
}

function getScoreLabel(score: ScoreRecord) {
  const entry = eventStore.eventEntries.find(e => e.id === score.eventEntryId)
  const event = eventStore.getEventById(score.eventId)
  return `${event?.name || ''} - ${entry?.athlete.name || ''} - 第${score.roundNumber}轮${score.laneNumber ? ' ' + score.laneNumber + '道' : ''} (${score.resultDisplay})`
}

function handleDelete(id: string) {
  exceptionStore.deleteRecord(id)
  ElMessage.success('删除成功')
}

const createDialogVisible = ref(false)
const createFormRef = ref()
const createForm = reactive({
  type: 'appeal' as ExceptionType,
  eventId: '',
  relatedScoreId: '' as string | undefined,
  title: '',
  description: '',
  applicant: '',
  applicantTeam: '',
  evidence: ''
})

const createRules = {
  type: [{ required: true, message: '请选择异常类型', trigger: 'change' }],
  eventId: [{ required: true, message: '请选择关联项目', trigger: 'change' }],
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  description: [{ required: true, message: '请输入详细描述', trigger: 'blur' }],
  applicant: [{ required: true, message: '请输入申请人姓名', trigger: 'blur' }],
  applicantTeam: [{ required: true, message: '请选择所属团队', trigger: 'change' }]
}

const relatedScores = computed<ScoreRecord[]>(() => {
  if (!createForm.eventId) return []
  return scoreStore.getScoresByEvent(createForm.eventId)
})

function handleEventSelect() {
  createForm.relatedScoreId = undefined
}

function openCreateDialog() {
  Object.assign(createForm, {
    type: 'appeal' as ExceptionType,
    eventId: '',
    relatedScoreId: undefined,
    title: '',
    description: '',
    applicant: '',
    applicantTeam: '',
    evidence: ''
  })
  createDialogVisible.value = true
}

async function submitCreateForm() {
  await createFormRef.value.validate()
  const event = eventStore.getEventById(createForm.eventId)
  if (!event) return

  exceptionStore.addRecord({
    type: createForm.type,
    eventId: createForm.eventId,
    eventName: event.name,
    relatedScoreId: createForm.relatedScoreId || undefined,
    title: createForm.title,
    description: createForm.description,
    applicant: createForm.applicant,
    applicantTeam: createForm.applicantTeam,
    evidence: createForm.evidence || undefined
  })

  ElMessage.success('异常记录已提交')
  createDialogVisible.value = false
}

const detailDialogVisible = ref(false)
const currentRecord = ref<ExceptionRecord | null>(null)

function openDetailDialog(row: ExceptionRecord) {
  currentRecord.value = row
  detailDialogVisible.value = true
}

const handleDialogVisible = ref(false)
const handleFormRef = ref()
const handlingRecordId = ref<string | null>(null)
const handleForm = reactive({
  status: 'resolved' as ExceptionStatus,
  handler: '',
  resolution: ''
})

const handleRules = {
  status: [{ required: true, message: '请选择处理结果', trigger: 'change' }],
  handler: [{ required: true, message: '请输入处理人姓名', trigger: 'blur' }],
  resolution: [{ required: true, message: '请输入处理说明', trigger: 'blur' }]
}

function openHandleDialog(row: ExceptionRecord) {
  handlingRecordId.value = row.id
  Object.assign(handleForm, {
    status: 'resolved' as ExceptionStatus,
    handler: '',
    resolution: ''
  })
  handleDialogVisible.value = true
}

async function submitHandleForm() {
  await handleFormRef.value.validate()
  if (!handlingRecordId.value) return

  exceptionStore.handleRecord(
    handlingRecordId.value,
    handleForm.status,
    handleForm.resolution,
    handleForm.handler
  )

  ElMessage.success('处理完成')
  handleDialogVisible.value = false
}
</script>

<style scoped>
.detail-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.detail-content {
  padding: 4px 0;
}
</style>
