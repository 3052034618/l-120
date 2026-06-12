<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">
        <el-icon><Trophy /></el-icon>
        项目管理
      </h2>
      <el-button type="primary" :icon="Plus" @click="openCreateDialog">
        新建项目
      </el-button>
    </div>

    <div class="card-wrapper mb-20">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="项目类型">
          <el-select v-model="filterForm.type" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="(label, key) in eventStore.eventTypeLabels" :key="key" :label="label" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filterForm.status" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="(label, key) in eventStore.statusLabels" :key="key" :label="label" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item label="性别组">
          <el-select v-model="filterForm.genderGroup" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="(label, key) in eventStore.genderGroupLabels" :key="key" :label="label" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item label="搜索">
          <el-input v-model="filterForm.keyword" placeholder="项目名称" style="width: 200px" clearable />
        </el-form-item>
      </el-form>
    </div>

    <div class="card-wrapper">
      <el-table :data="filteredEvents" stripe style="width: 100%" row-key="id">
        <el-table-column prop="name" label="项目名称" min-width="160" />
        <el-table-column label="项目类型" width="100">
          <template #default="{ row }">
            <el-tag type="primary">{{ getEventTypeLabel(row.type) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="组别" width="140">
          <template #default="{ row }">
            {{ getGenderGroupLabel(row.genderGroup) }} / {{ getAgeGroupLabel(row.ageGroup) }}
          </template>
        </el-table-column>
        <el-table-column label="赛道/轮次" width="110">
          <template #default="{ row }">
            {{ row.type === 'sprint' || row.type === 'relay' ? row.lanes + '道' : '-' }} / {{ row.rounds }}轮
          </template>
        </el-table-column>
        <el-table-column prop="promotionRule.description" label="晋级规则" min-width="160" />
        <el-table-column label="计分方式" width="100">
          <template #default="{ row }">
            {{ getScoringMethodLabel(row.scoringMethod) }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <div style="display: flex; align-items: center; gap: 6px">
              <el-tag :type="getStatusType(row.status)">{{ getEventStatusLabel(row.status) }}</el-tag>
              <el-tag v-if="row.locked" type="warning" effect="dark" size="small">
                <el-icon><Lock /></el-icon>
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="320" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEntryDialog(row)">参赛名单</el-button>
            <el-button link type="primary" :disabled="row.locked" @click="openEditDialog(row)">编辑</el-button>
            <el-dropdown @command="onDropdownCommand(row)">
              <el-button link type="primary">
                状态变更 <el-icon class="el-icon--right"><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="pending">待开始</el-dropdown-item>
                  <el-dropdown-item command="ongoing">进行中</el-dropdown-item>
                  <el-dropdown-item command="finished">已结束</el-dropdown-item>
                  <el-dropdown-item divided :command="row.locked ? 'unlock' : 'lock'">
                    <el-icon style="margin-right: 4px"><Lock v-if="!row.locked" /><Unlock v-else /></el-icon>
                    {{ row.locked ? '解锁项目' : '锁定项目' }}
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <el-popconfirm
              v-if="!row.locked"
              title="确定要删除该项目吗？"
              @confirm="handleDelete(row.id)"
            >
              <template #reference>
                <el-button link type="danger">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="eventDialogVisible"
      :title="isEdit ? '编辑项目' : '新建项目'"
      width="700px"
      destroy-on-close
    >
      <el-form :model="eventForm" :rules="eventRules" ref="eventFormRef" label-width="110px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="项目名称" prop="name">
              <el-input v-model="eventForm.name" placeholder="如：男子100米" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="项目类型" prop="type">
              <el-select v-model="eventForm.type" style="width: 100%">
                <el-option v-for="(label, key) in eventStore.eventTypeLabels" :key="key" :label="label" :value="key" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="性别组" prop="genderGroup">
              <el-select v-model="eventForm.genderGroup" style="width: 100%">
                <el-option v-for="(label, key) in eventStore.genderGroupLabels" :key="key" :label="label" :value="key" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="年龄组" prop="ageGroup">
              <el-select v-model="eventForm.ageGroup" style="width: 100%">
                <el-option v-for="(label, key) in eventStore.ageGroupLabels" :key="key" :label="label" :value="key" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20" v-if="eventForm.type === 'sprint' || eventForm.type === 'relay'">
          <el-col :span="12">
            <el-form-item label="赛道数" prop="lanes">
              <el-input-number v-model="eventForm.lanes" :min="2" :max="10" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="轮次数" prop="rounds">
              <el-input-number v-model="eventForm.rounds" :min="1" :max="5" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20" v-else>
          <el-col :span="12">
            <el-form-item label="轮次数" prop="rounds">
              <el-input-number v-model="eventForm.rounds" :min="1" :max="5" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="计分方式" prop="scoringMethod">
          <el-select v-model="eventForm.scoringMethod" style="width: 50%">
            <el-option v-for="(label, key) in eventStore.scoringMethodLabels" :key="key" :label="label" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item label="晋级规则">
          <el-radio-group v-model="promotionType">
            <el-radio value="topN">前N名</el-radio>
            <el-radio value="percentage">百分比</el-radio>
            <el-radio value="all">全部晋级</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="promotionType === 'topN'" label="晋级人数">
          <el-input-number v-model="promotionValue" :min="1" :max="20" />
        </el-form-item>
        <el-form-item v-if="promotionType === 'percentage'" label="晋级百分比">
          <el-input-number v-model="promotionValue" :min="1" :max="100" />
          <span style="margin-left: 8px">%</span>
        </el-form-item>
        <el-form-item label="计分规则">
          <div class="scoring-rules">
            <div v-for="(points, idx) in eventForm.scoringRules" :key="idx" class="scoring-item">
              <span>第{{ idx + 1 }}名:</span>
              <el-input-number v-model="eventForm.scoringRules[idx]" :min="0" :max="50" size="small" />
              <span>分</span>
            </div>
            <el-button size="small" type="primary" plain @click="addScoringRule">+ 添加名次</el-button>
            <el-button v-if="eventForm.scoringRules.length > 1" size="small" type="danger" plain @click="removeScoringRule">
              - 删除末位
            </el-button>
          </div>
        </el-form-item>
        <el-form-item label="项目描述">
          <el-input v-model="eventForm.description" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="eventDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitEventForm">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="entryDialogVisible" title="参赛名单管理" width="900px" destroy-on-close>
      <div v-if="currentEvent" class="entry-dialog-content">
        <div class="section-title">
          {{ currentEvent.name }} - 第{{ currentRound }}轮
          <el-select v-model="currentRound" style="margin-left: 12px; width: 100px">
            <el-option v-for="r in currentEvent.rounds" :key="r" :label="'第' + r + '轮'" :value="r" />
          </el-select>
        </div>

        <div class="flex-between mb-16">
          <div>
            <span>已报名: {{ currentEntries.length }} 人</span>
          </div>
          <el-button type="primary" :icon="User" @click="addAthleteDialogVisible = true">添加参赛运动员</el-button>
        </div>

        <el-table :data="currentEntries" stripe size="small">
          <el-table-column type="index" label="#" width="50" />
          <el-table-column label="小组" width="70">
            <template #default="{ row }">
              <el-tag size="small" type="info">G{{ row.groupNumber }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column v-if="currentEvent.type === 'sprint' || currentEvent.type === 'relay'" label="道次" width="70">
            <template #default="{ row }">
              <el-tag size="small" type="warning">{{ row.laneNumber }}道</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="athlete.name" label="姓名" width="100" />
          <el-table-column prop="athlete.studentId" label="学号" width="120" />
          <el-table-column prop="athlete.team" label="学院" min-width="140" />
          <el-table-column label="性别" width="60">
            <template #default="{ row }">
              {{ row.athlete.gender === 'male' ? '男' : '女' }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="80">
            <template #default="{ row }">
              <el-popconfirm title="移除该运动员？" @confirm="removeEntry(row.id)">
                <template #reference>
                  <el-button link type="danger" size="small">移除</el-button>
                </template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-dialog>

    <el-dialog v-model="addAthleteDialogVisible" title="添加参赛运动员" width="700px" destroy-on-close>
      <div class="card-wrapper">
        <el-form :inline="true" :model="athleteFilter">
          <el-form-item label="学院">
            <el-select v-model="athleteFilter.team" placeholder="全部" clearable style="width: 160px">
              <el-option v-for="team in athleteStore.allTeams" :key="team" :label="team" :value="team" />
            </el-select>
          </el-form-item>
          <el-form-item label="搜索">
            <el-input v-model="athleteFilter.keyword" placeholder="姓名/学号" style="width: 200px" clearable />
          </el-form-item>
        </el-form>
      </div>
      <div style="margin-top: 16px">
        <el-table
          ref="athleteTableRef"
          :data="filteredAthletes"
          stripe
          size="small"
          @selection-change="handleAthleteSelection"
        >
          <el-table-column type="selection" width="50" />
          <el-table-column prop="name" label="姓名" width="100" />
          <el-table-column prop="studentId" label="学号" width="120" />
          <el-table-column prop="team" label="学院" min-width="140" />
          <el-table-column label="性别" width="60">
            <template #default="{ row }">
              {{ row.gender === 'male' ? '男' : '女' }}
            </template>
          </el-table-column>
          <el-table-column prop="ageGroup" label="年级" width="80">
            <template #default="{ row }">
              {{ getAgeGroupLabel(row.ageGroup) }}
            </template>
          </el-table-column>
        </el-table>
      </div>
      <template #footer>
        <span style="float: left">已选 {{ selectedAthleteIds.length }} 人</span>
        <el-button @click="addAthleteDialogVisible = false">取消</el-button>
        <el-button type="primary" :disabled="selectedAthleteIds.length === 0" @click="confirmAddAthletes">
          确认添加
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Trophy, Plus, ArrowDown, User, Lock, Unlock
} from '@element-plus/icons-vue'
import { useEventStore } from '@/stores/event'
import { useAthleteStore } from '@/stores/athlete'
import type { SportsEvent, EventType, GenderGroup, PromotionRule, ScoringMethod, AgeGroup } from '@/types'

const eventStore = useEventStore()
const athleteStore = useAthleteStore()

const filterForm = reactive<{
  type?: EventType
  status?: SportsEvent['status']
  genderGroup?: GenderGroup
  keyword?: string
}>({})

const filteredEvents = computed(() => eventStore.filterEvents(filterForm))

function getStatusType(status: SportsEvent['status']) {
  const map: Record<SportsEvent['status'], string> = {
    draft: 'info',
    pending: 'warning',
    ongoing: 'primary',
    finished: 'success'
  }
  return map[status] as any
}

function getEventTypeLabel(type: EventType) {
  return eventStore.eventTypeLabels[type]
}
function getGenderGroupLabel(g: GenderGroup) {
  return eventStore.genderGroupLabels[g]
}
function getAgeGroupLabel(a: AgeGroup) {
  return eventStore.ageGroupLabels[a]
}
function getScoringMethodLabel(s: ScoringMethod) {
  return eventStore.scoringMethodLabels[s]
}
function getEventStatusLabel(s: SportsEvent['status']) {
  return eventStore.statusLabels[s]
}

function handleStatusChange(row: SportsEvent, status: string) {
  if (status === 'lock') {
    if (row.locked) return
    eventStore.lockEvent(row.id, '管理员')
    ElMessage.success('项目已锁定，成绩和异常记录将不可修改')
    return
  }
  if (status === 'unlock') {
    if (!row.locked) return
    eventStore.unlockEvent(row.id)
    ElMessage.success('项目已解锁，可以继续调整成绩')
    return
  }
  eventStore.updateEventStatus(row.id, status as SportsEvent['status'])
  ElMessage.success(`状态已更新为"${eventStore.statusLabels[status as SportsEvent['status']]}"`)
}

function onDropdownCommand(row: SportsEvent) {
  return (cmd: unknown) => {
    handleStatusChange(row, String(cmd))
  }
}

function handleDelete(id: string) {
  eventStore.deleteEvent(id)
  ElMessage.success('删除成功')
}

const eventDialogVisible = ref(false)
const isEdit = ref(false)
const editingId = ref<string | null>(null)
const eventFormRef = ref()
const promotionType = ref<'topN' | 'percentage' | 'all'>('topN')
const promotionValue = ref(4)

const eventForm = reactive({
  name: '',
  type: 'sprint' as EventType,
  genderGroup: 'male' as GenderGroup,
  ageGroup: 'freshman' as AgeGroup,
  lanes: 8,
  rounds: 1,
  scoringMethod: 'time' as ScoringMethod,
  scoringRules: [7, 5, 4, 3, 2, 1] as number[],
  description: ''
})

const eventRules = {
  name: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择项目类型', trigger: 'change' }],
  genderGroup: [{ required: true, message: '请选择性别组', trigger: 'change' }],
  ageGroup: [{ required: true, message: '请选择年龄组', trigger: 'change' }],
  rounds: [{ required: true, message: '请输入轮次数', trigger: 'blur' }],
  scoringMethod: [{ required: true, message: '请选择计分方式', trigger: 'change' }]
}

function resetEventForm() {
  Object.assign(eventForm, {
    name: '',
    type: 'sprint' as EventType,
    genderGroup: 'male' as GenderGroup,
    ageGroup: 'freshman' as AgeGroup,
    lanes: 8,
    rounds: 1,
    scoringMethod: 'time' as ScoringMethod,
    scoringRules: [7, 5, 4, 3, 2, 1],
    description: ''
  })
  promotionType.value = 'topN'
  promotionValue.value = 4
}

function openCreateDialog() {
  isEdit.value = false
  editingId.value = null
  resetEventForm()
  eventDialogVisible.value = true
}

function openEditDialog(row: SportsEvent) {
  isEdit.value = true
  editingId.value = row.id
  Object.assign(eventForm, {
    name: row.name,
    type: row.type,
    genderGroup: row.genderGroup,
    ageGroup: row.ageGroup,
    lanes: row.lanes,
    rounds: row.rounds,
    scoringMethod: row.scoringMethod,
    scoringRules: [...row.scoringRules],
    description: row.description || ''
  })
  promotionType.value = row.promotionRule.type
  promotionValue.value = row.promotionRule.value
  eventDialogVisible.value = true
}

function addScoringRule() {
  eventForm.scoringRules.push(0)
}

function removeScoringRule() {
  if (eventForm.scoringRules.length > 1) {
    eventForm.scoringRules.pop()
  }
}

function buildPromotionRule(): PromotionRule {
  let description = ''
  if (promotionType.value === 'topN') {
    description = `每组前${promotionValue.value}名晋级`
  } else if (promotionType.value === 'percentage') {
    description = `每组前${promotionValue.value}%晋级`
  } else {
    description = '全部晋级'
  }
  return {
    type: promotionType.value,
    value: promotionValue.value,
    description
  }
}

async function submitEventForm() {
  await eventFormRef.value.validate()
  const data = {
    ...eventForm,
    promotionRule: buildPromotionRule()
  }
  if (isEdit.value && editingId.value) {
    eventStore.updateEvent(editingId.value, data)
    ElMessage.success('更新成功')
  } else {
    eventStore.createEvent(data)
    ElMessage.success('创建成功')
  }
  eventDialogVisible.value = false
}

const entryDialogVisible = ref(false)
const currentEvent = ref<SportsEvent | null>(null)
const currentRound = ref(1)

const currentEntries = computed(() => {
  if (!currentEvent.value) return []
  return eventStore.getEntriesByEventAndRound(currentEvent.value.id, currentRound.value)
})

function openEntryDialog(row: SportsEvent) {
  currentEvent.value = row
  currentRound.value = 1
  entryDialogVisible.value = true
}

function removeEntry(entryId: string) {
  const idx = eventStore.eventEntries.findIndex(e => e.id === entryId)
  if (idx !== -1) {
    eventStore.eventEntries.splice(idx, 1)
    ElMessage.success('移除成功')
  }
}

const addAthleteDialogVisible = ref(false)
const athleteTableRef = ref()
const athleteFilter = reactive<{ team?: string; keyword?: string }>({})
const selectedAthleteIds = ref<string[]>([])

const filteredAthletes = computed(() => {
  if (!currentEvent.value) return []
  const base = athleteStore.filterAthletes({
    team: athleteFilter.team,
    keyword: athleteFilter.keyword,
    gender: currentEvent.value.genderGroup === 'mixed' ? undefined : currentEvent.value.genderGroup,
    ageGroup: currentEvent.value.ageGroup
  })
  const existingIds = new Set(currentEntries.value.map(e => e.athleteId))
  return base.filter(a => !existingIds.has(a.id))
})

function handleAthleteSelection(selection: any[]) {
  selectedAthleteIds.value = selection.map(s => s.id)
}

function confirmAddAthletes() {
  if (!currentEvent.value) return
  eventStore.addAthletesToEvent(currentEvent.value.id, selectedAthleteIds.value, currentRound.value)
  ElMessage.success(`已添加 ${selectedAthleteIds.value} 名运动员`)
  addAthleteDialogVisible.value = false
  selectedAthleteIds.value = []
  athleteTableRef.value?.clearSelection()
}
</script>

<style scoped>
.scoring-rules {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.scoring-item {
  display: flex;
  align-items: center;
  gap: 6px;
  background: #f5f7fa;
  padding: 6px 10px;
  border-radius: 4px;
}
</style>
