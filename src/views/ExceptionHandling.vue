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
          <div v-if="createForm.type === 'correction' && !createForm.relatedScoreId" style="font-size: 12px; color: #e6a23c; margin-top: 4px">
            提示：成绩更正建议选择关联具体成绩记录，处理时可同步更新成绩数据
          </div>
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

    <el-dialog v-model="detailDialogVisible" title="异常记录详情" width="680px" destroy-on-close>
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
          <el-descriptions-item v-if="currentRecord.relatedScoreId" label="关联成绩ID" :span="2">
            <span style="font-family: monospace">{{ currentRecord.relatedScoreId }}</span>
          </el-descriptions-item>
          <el-descriptions-item v-if="currentRecord.correctionDiff" label="成绩更正差异" :span="2">
            <div class="correction-diff">
              <div class="diff-row">
                <span class="diff-label">更正前成绩：</span>
                <el-tag type="danger" effect="plain">{{ currentRecord.correctionDiff.beforeDisplay }}</el-tag>
                <span style="margin-left: 8px; font-size: 12px">
                  {{ currentRecord.correctionDiff.beforeQualified ? '有效' : '无效' }}
                </span>
              </div>
              <el-icon style="color: #909399"><ArrowDown /></el-icon>
              <div class="diff-row">
                <span class="diff-label">更正后成绩：</span>
                <el-tag type="success" effect="dark">{{ currentRecord.correctionDiff.afterDisplay }}</el-tag>
                <span style="margin-left: 8px; font-size: 12px">
                  {{ currentRecord.correctionDiff.afterQualified ? '有效' : '无效' }}
                </span>
              </div>
              <div class="diff-row diff-delta">
                <span class="diff-label">差异：</span>
                <span :class="getDeltaClass(currentRecord.correctionDiff)">
                  {{ getDeltaText(currentRecord.correctionDiff) }}
                </span>
              </div>
            </div>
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

    <el-dialog v-model="handleDialogVisible" title="处理异常" :width="isCorrectionWithScore ? 640 : 560" destroy-on-close>
      <el-form :model="handleForm" :rules="handleRules" ref="handleFormRef" label-width="110px">
        <el-alert
          v-if="isCorrectionWithScore && relatedScoreInfo"
          :title="'将同步更新关联成绩：' + relatedScoreInfo.label"
          type="info"
          show-icon
          :closable="false"
          style="margin-bottom: 16px"
        />
        <el-form-item label="处理结果" prop="status">
          <el-radio-group v-model="handleForm.status">
            <el-radio value="approved">批准</el-radio>
            <el-radio value="rejected">驳回</el-radio>
            <el-radio value="resolved">已解决</el-radio>
          </el-radio-group>
        </el-form-item>

        <template v-if="isCorrectionWithScore && (handleForm.status === 'approved' || handleForm.status === 'resolved')">
          <el-divider content-position="left">成绩更正内容</el-divider>
          <el-form-item label="更正前成绩">
            <el-tag type="info" effect="plain" style="font-size: 14px; padding: 6px 14px">
              {{ correctionForm.beforeDisplay }}
              <span style="margin-left: 8px; font-weight: normal">
                ({{ correctionForm.beforeQualified ? '有效' : '无效' }})
              </span>
            </el-tag>
          </el-form-item>
          <el-form-item label="更正后成绩" prop="correctionResult">
            <el-input v-model="handleForm.correctionResult" :placeholder="correctionPlaceholder" style="width: 50%; display: inline-block">
              <template #append>{{ correctionUnit }}</template>
            </el-input>
          </el-form-item>
          <el-form-item label="是否有效">
            <el-switch v-model="handleForm.correctionQualified" />
          </el-form-item>
          <el-form-item label="备注说明">
            <el-input v-model="handleForm.correctionRemark" placeholder="添加到成绩备注中的说明（可选）" />
          </el-form-item>
        </template>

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
import { Warning, Plus, ArrowDown } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import { useExceptionStore } from '@/stores/exception'
import { useEventStore } from '@/stores/event'
import { useAthleteStore } from '@/stores/athlete'
import { useScoreStore } from '@/stores/score'
import type { ExceptionRecord, ExceptionType, ExceptionStatus, ScoreRecord, ScoreCorrectionDiff, SportsEvent } from '@/types'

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

function getDeltaClass(diff: ScoreCorrectionDiff) {
  if (!diff.beforeQualified && diff.afterQualified) return 'delta-improved'
  if (diff.beforeQualified && !diff.afterQualified) return 'delta-worse'
  if (!diff.beforeQualified && !diff.afterQualified) return 'delta-neutral'
  const isDistance = diff.afterDisplay.includes('m')
  const delta = diff.afterResult - diff.beforeResult
  if (delta === 0) return 'delta-neutral'
  if (isDistance) {
    return delta > 0 ? 'delta-improved' : 'delta-worse'
  } else {
    return delta < 0 ? 'delta-improved' : 'delta-worse'
  }
}

function getDeltaText(diff: ScoreCorrectionDiff) {
  if (!diff.beforeQualified && diff.afterQualified) return '由无效改为有效，可参与排名'
  if (diff.beforeQualified && !diff.afterQualified) return '由有效改为无效，不再参与排名'
  if (!diff.beforeQualified && !diff.afterQualified) return '均为无效成绩'
  const isDistance = diff.afterDisplay.includes('m')
  const delta = Math.abs(diff.afterResult - diff.beforeResult)
  const unit = isDistance ? '米' : '秒'
  let direction: string
  if (delta === 0) return '成绩未变'
  if (isDistance) {
    direction = diff.afterResult > diff.beforeResult ? '更远' : '更近'
  } else {
    direction = diff.afterResult < diff.beforeResult ? '更快' : '更慢'
  }
  return `${direction} ${delta.toFixed(2)} ${unit}`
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

  if (event.locked) {
    ElMessage.warning('该项目已锁定，无法新增异常记录')
    return
  }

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
const handlingRecord = ref<ExceptionRecord | null>(null)
const correctionForm = reactive({
  beforeResult: 0,
  beforeDisplay: '',
  beforeQualified: true,
  event: null as SportsEvent | null
})

const handleForm = reactive({
  status: 'resolved' as ExceptionStatus,
  handler: '',
  resolution: '',
  correctionResult: '',
  correctionQualified: true,
  correctionRemark: ''
})

const handleRules = {
  status: [{ required: true, message: '请选择处理结果', trigger: 'change' }],
  handler: [{ required: true, message: '请输入处理人姓名', trigger: 'blur' }],
  resolution: [{ required: true, message: '请输入处理说明', trigger: 'blur' }]
}

const isCorrectionWithScore = computed(() => {
  return handlingRecord.value?.type === 'correction' && !!handlingRecord.value?.relatedScoreId
})

const relatedScoreInfo = computed(() => {
  if (!handlingRecord.value?.relatedScoreId) return null
  const score = scoreStore.getScoreById(handlingRecord.value.relatedScoreId)
  if (!score) return null
  return { score, label: getScoreLabel(score) }
})

const correctionPlaceholder = computed(() => {
  if (!correctionForm.event) return '请输入成绩'
  return correctionForm.event.scoringMethod === 'time'
    ? '如：10.85 或 1\'05.23'
    : '如：6.85'
})

const correctionUnit = computed(() => {
  if (!correctionForm.event) return ''
  return correctionForm.event.scoringMethod === 'time' ? 's' : 'm'
})

function openHandleDialog(row: ExceptionRecord) {
  handlingRecordId.value = row.id
  handlingRecord.value = row
  Object.assign(handleForm, {
    status: 'resolved' as ExceptionStatus,
    handler: '',
    resolution: '',
    correctionResult: '',
    correctionQualified: true,
    correctionRemark: ''
  })

  if (row.type === 'correction' && row.relatedScoreId) {
    const score = scoreStore.getScoreById(row.relatedScoreId)
    const event = eventStore.getEventById(row.eventId)
    if (score && event) {
      correctionForm.beforeResult = score.result
      correctionForm.beforeDisplay = score.resultDisplay
      correctionForm.beforeQualified = score.isQualified
      correctionForm.event = event
      handleForm.correctionResult = ''
      handleForm.correctionQualified = score.isQualified
    }
  }

  handleDialogVisible.value = true
}

async function submitHandleForm() {
  await handleFormRef.value.validate()
  if (!handlingRecordId.value) return
  const event = eventStore.getEventById(handlingRecord.value!.eventId)
  if (event?.locked) {
    ElMessage.warning('该项目已锁定，无法处理异常记录')
    return
  }

  let correctionDiff: ScoreCorrectionDiff | undefined

  if (isCorrectionWithScore.value && (handleForm.status === 'approved' || handleForm.status === 'resolved')) {
    const scoreId = handlingRecord.value!.relatedScoreId!
    const score = scoreStore.getScoreById(scoreId)
    const event = correctionForm.event

    if (!score || !event) {
      ElMessage.warning('未找到关联成绩记录，仅更新处理状态')
    } else {
      const parsedResult = scoreStore.parseTimeString(handleForm.correctionResult)
      if (parsedResult === null) {
        ElMessage.error('更正后成绩格式不正确，请重新输入')
        return
      }

      const beforeDisplay = score.resultDisplay
      const beforeQualified = score.isQualified

      const newRemark = [score.remark, handleForm.correctionRemark, `[更正于 ${dayjs().format('YYYY-MM-DD HH:mm')}]`]
        .filter(Boolean).join('；')

      const scoringMethod = event.scoringMethod === 'distance' ? 'distance' : 'time'
      scoreStore.updateScore(scoreId, {
        result: parsedResult,
        resultDisplay: scoreStore.formatResult(parsedResult, scoringMethod),
        isQualified: handleForm.correctionQualified,
        remark: newRemark,
        scoringMethod
      })

      correctionDiff = {
        beforeResult: score.result,
        afterResult: parsedResult,
        beforeDisplay,
        afterDisplay: scoreStore.formatResult(parsedResult, scoringMethod),
        beforeQualified,
        afterQualified: handleForm.correctionQualified
      }

      ElMessage.success('成绩已同步更新')
    }
  }

  exceptionStore.handleRecord(
    handlingRecordId.value,
    handleForm.status,
    handleForm.resolution,
    handleForm.handler,
    correctionDiff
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

.correction-diff {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 6px;
}

.diff-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.diff-label {
  color: #606266;
  font-size: 13px;
  min-width: 88px;
}

.diff-delta span {
  font-weight: 600;
  font-size: 13px;
}

.delta-improved { color: #67c23a; }
.delta-worse { color: #f56c6c; }
.delta-neutral { color: #909399; }
</style>
