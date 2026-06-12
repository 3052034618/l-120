<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">
        <el-icon><EditPen /></el-icon>
        成绩录入
      </h2>
    </div>

    <div class="card-wrapper mb-20">
      <el-form :inline="true" :model="selectForm">
        <el-form-item label="选择项目">
          <el-select v-model="selectForm.eventId" placeholder="请选择赛事项目" style="width: 280px" @change="handleEventChange">
            <el-option
              v-for="event in availableEvents"
              :key="event.id"
              :label="`${event.name} (${eventStore.statusLabels[event.status]})`"
              :value="event.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="轮次" v-if="selectedEvent">
          <el-select v-model="selectForm.round" style="width: 120px">
            <el-option v-for="r in selectedEvent.rounds" :key="r" :label="'第' + r + '轮'" :value="r" />
          </el-select>
        </el-form-item>
        <el-form-item label="小组" v-if="selectedEvent">
          <el-select v-model="selectForm.group" placeholder="全部小组" clearable style="width: 140px">
            <el-option v-for="g in groupNumbers" :key="g" :label="'第' + g + '组'" :value="g" />
          </el-select>
        </el-form-item>
        <el-form-item label="记录人">
          <el-input v-model="selectForm.recorder" placeholder="请输入记录人姓名" style="width: 160px" />
        </el-form-item>
      </el-form>
    </div>

    <div v-if="selectedEvent" class="score-entry-layout">
      <div class="card-wrapper entry-panel">
        <div class="section-title">
          {{ selectedEvent.name }} - 第{{ selectForm.round }}轮
          <span v-if="selectForm.group" style="font-size: 14px; margin-left: 12px; color: #606266">
            第{{ selectForm.group }}组
          </span>
          <el-tag v-if="selectedEvent.locked" type="warning" effect="dark" style="margin-left: 12px">
            <el-icon style="margin-right: 4px"><Lock /></el-icon>
            已锁定
          </el-tag>
        </div>
        <el-alert
          v-if="selectedEvent.locked"
          type="warning"
          :closable="false"
          show-icon
          style="margin-bottom: 16px"
          title="项目已锁定，无法录入或修改成绩"
          description="如需调整，请先在项目管理中解锁该项目"
        />

        <div v-if="isTimedEvent" class="stopwatch-section mb-20">
          <div class="section-title" style="font-size: 14px">电子秒表</div>
          <div class="stopwatch-display">
            <span class="stopwatch-time">{{ formatStopwatch(stopwatchTime) }}</span>
            <div class="stopwatch-buttons">
              <el-button
                v-if="!stopwatchRunning"
                type="primary"
                size="large"
                :icon="VideoPlay"
                @click="startStopwatch"
              >
                {{ stopwatchTime === 0 ? '开始' : '继续' }}
              </el-button>
              <el-button
                v-else
                type="warning"
                size="large"
                :icon="VideoPause"
                @click="pauseStopwatch"
              >
                暂停
              </el-button>
              <el-button
                size="large"
                :icon="Flag"
                type="success"
                :disabled="!stopwatchRunning && stopwatchTime === 0"
                @click="lapTime"
              >
                记录
              </el-button>
              <el-button
                size="large"
                :icon="RefreshRight"
                @click="resetStopwatch"
              >
                重置
              </el-button>
            </div>
            <div v-if="lapTimes.length > 0" class="lap-times">
              <div v-for="(t, idx) in lapTimes" :key="idx" class="lap-item">
                <el-tag type="info">#{{ idx + 1 }}</el-tag>
                <span class="lap-time">{{ formatStopwatch(t) }}</span>
                <el-button link type="primary" size="small" @click="useLapTime(t)">使用</el-button>
              </div>
            </div>
          </div>
        </div>

        <el-table :data="currentEntries" stripe>
          <el-table-column label="道次" width="80" v-if="isTimedEvent">
            <template #default="{ row }">
              <el-tag size="large" type="warning" effect="dark">{{ row.laneNumber }}道</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="小组" width="90">
            <template #default="{ row }">
              <el-tag size="small" type="info">第{{ row.groupNumber }}组</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="athlete.name" label="姓名" width="100" />
          <el-table-column prop="athlete.team" label="学院" min-width="140" />
          <el-table-column :label="isTimedEvent ? '成绩(秒)' : '成绩(米)'" width="180">
            <template #default="{ row }">
              <el-input
                v-model="row.tempScore"
                :placeholder="isTimedEvent ? '如: 10.85 或 1\'05.23' : '如: 6.85'"
                size="small"
                @change="handleScoreInput(row)"
              >
                <template #append>
                  {{ isTimedEvent ? 's' : 'm' }}
                </template>
              </el-input>
            </template>
          </el-table-column>
          <el-table-column v-if="!isTimedEvent" label="犯规次数" width="110">
            <template #default="{ row }">
              <el-input-number v-model="row.tempFoulCount" :min="0" :max="6" size="small" />
            </template>
          </el-table-column>
          <el-table-column label="风速" width="130" v-if="selectedEvent.type === 'sprint' || selectedEvent.type === 'longJump'">
            <template #default="{ row }">
              <el-input-number
                v-model="row.tempWindSpeed"
                :precision="1"
                :step="0.1"
                :min="-5"
                :max="5"
                size="small"
                controls-position="right"
              >
                <template #append>m/s</template>
              </el-input-number>
            </template>
          </el-table-column>
          <el-table-column label="有效" width="70">
            <template #default="{ row }">
              <el-switch v-model="row.tempIsQualified" />
            </template>
          </el-table-column>
          <el-table-column label="备注" min-width="160">
            <template #default="{ row }">
              <el-input v-model="row.tempRemark" placeholder="备注信息" size="small" />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button
                type="primary"
                link
                size="small"
                :disabled="!canSaveEntry(row)"
                @click="saveEntryScore(row)"
              >
                保存
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="card-wrapper preview-panel">
        <div class="flex-between mb-16">
          <div class="section-title" style="margin-bottom: 0">
            <el-icon><DataLine /></el-icon>
            小组排名预览
          </div>
          <el-button type="primary" size="small" :icon="Sort" @click="refreshPreview">
            刷新排名
          </el-button>
        </div>
        <el-empty v-if="previewRankings.length === 0" description="暂无成绩数据" :image-size="80" />
        <el-table v-else :data="previewRankings" stripe size="small">
          <el-table-column label="名次" width="70">
            <template #default="{ row }">
              <el-tag :type="getRankTagType(row.rankInGroup!)" effect="dark" size="large">
                {{ row.rankInGroup }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="道次" width="70" v-if="isTimedEvent">
            <template #default="{ row }">
              {{ row.laneNumber }}道
            </template>
          </el-table-column>
          <el-table-column prop="athleteName" label="姓名" width="90" />
          <el-table-column prop="team" label="学院" min-width="120" />
          <el-table-column prop="resultDisplay" label="成绩" width="110" align="right" />
          <el-table-column v-if="selectedEvent.type === 'sprint' || selectedEvent.type === 'longJump'" label="风速" width="90">
            <template #default="{ row }">
              <span v-if="row.windSpeed !== undefined && row.windSpeed !== null">
                {{ row.windSpeed > 0 ? '+' : '' }}{{ row.windSpeed.toFixed(1) }}
              </span>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="犯规" width="60">
            <template #default="{ row }">
              <span v-if="row.foulCount">{{ row.foulCount }}</span>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="70">
            <template #default="{ row }">
              <el-tag v-if="row.isQualified" type="success" size="small">有效</el-tag>
              <el-tag v-else type="danger" size="small">无效</el-tag>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>

    <el-empty v-else description="请选择赛事项目开始录入成绩" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onUnmounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import {
  EditPen, VideoPlay, VideoPause, Flag, RefreshRight, DataLine, Sort, Lock
} from '@element-plus/icons-vue'
import { useEventStore } from '@/stores/event'
import { useScoreStore } from '@/stores/score'
import type { EventEntry, ScoreRecord, SportsEvent } from '@/types'

const eventStore = useEventStore()
const scoreStore = useScoreStore()

interface EntryRow extends EventEntry {
  tempScore: string
  tempFoulCount: number
  tempWindSpeed: number | null
  tempIsQualified: boolean
  tempRemark: string
}

const selectForm = reactive({
  eventId: '' as string,
  round: 1 as number,
  group: undefined as number | undefined,
  recorder: '' as string
})

const availableEvents = computed(() => eventStore.activeEvents)

const selectedEvent = computed<SportsEvent | null>(() => {
  if (!selectForm.eventId) return null
  return eventStore.getEventById(selectForm.eventId) || null
})

const isTimedEvent = computed(() => {
  return selectedEvent.value?.scoringMethod === 'time'
})

function handleEventChange() {
  selectForm.round = 1
  selectForm.group = undefined
}

const groupNumbers = computed(() => {
  if (!selectForm.eventId) return []
  const entries = eventStore.getEntriesByEventAndRound(selectForm.eventId, selectForm.round)
  const nums = new Set(entries.filter(e => e.checkInStatus !== 'absent').map(e => e.groupNumber))
  return Array.from(nums).sort((a, b) => a - b)
})

const currentEntries = computed<EntryRow[]>(() => {
  if (!selectForm.eventId) return []
  let entries = eventStore.getEntriesByEventAndRound(selectForm.eventId, selectForm.round)
  if (selectForm.group !== undefined) {
    entries = entries.filter(e => e.groupNumber === selectForm.group)
  }
  entries = entries.filter(e => e.checkInStatus !== 'absent')

  return entries.map(e => {
    const existing = scoreStore.getScoresByEventEntry(e.id)
    const lastScore = existing[existing.length - 1]
    return {
      ...e,
      tempScore: lastScore ? formatScoreForInput(lastScore.result) : '',
      tempFoulCount: lastScore?.foulCount || 0,
      tempWindSpeed: lastScore?.windSpeed ?? null,
      tempIsQualified: lastScore?.isQualified ?? true,
      tempRemark: lastScore?.remark || ''
    } as EntryRow
  }).sort((a, b) => {
    if (a.groupNumber !== b.groupNumber) return a.groupNumber - b.groupNumber
    if (a.laneNumber !== undefined && b.laneNumber !== undefined) return a.laneNumber - b.laneNumber
    return a.athlete.name.localeCompare(b.athlete.name)
  })
})

function formatScoreForInput(result: number) {
  if (isTimedEvent.value) {
    const totalSeconds = result
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    if (minutes > 0) {
      return `${minutes}'${seconds.toFixed(2).padStart(5, '0')}`
    }
    return seconds.toFixed(2)
  }
  return result.toFixed(2)
}

function handleScoreInput(row: EntryRow) {
  // 可以做实时校验
}

function canSaveEntry(row: EntryRow) {
  if (!row.tempScore) return false
  const parsed = scoreStore.parseTimeString(row.tempScore)
  if (parsed === null || isNaN(parsed) || parsed <= 0) return false
  if (!selectForm.recorder) return false
  return true
}

function saveEntryScore(row: EntryRow) {
  if (!selectedEvent.value) return
  if (selectedEvent.value.locked) {
    ElMessage.warning('项目已锁定，无法修改成绩')
    return
  }
  const result = scoreStore.parseTimeString(row.tempScore)
  if (result === null) {
    ElMessage.error('成绩格式不正确')
    return
  }

  const scoringMethod = selectedEvent.value.scoringMethod === 'time' ? 'time' : 'distance'

  const { isNew, diff } = scoreStore.addScore({
    eventId: selectForm.eventId,
    eventEntryId: row.id,
    athleteId: row.athleteId,
    roundNumber: selectForm.round,
    groupNumber: row.groupNumber,
    laneNumber: row.laneNumber,
    result,
    scoringMethod,
    windSpeed: row.tempWindSpeed ?? undefined,
    foulCount: row.tempFoulCount,
    isQualified: row.tempIsQualified,
    remark: row.tempRemark,
    recorder: selectForm.recorder
  })

  if (isNew) {
    ElMessage.success(`已保存 ${row.athlete.name} 的成绩`)
  } else {
    let msg = `已更新 ${row.athlete.name} 的成绩`
    if (diff) {
      msg += ` (${diff.beforeDisplay} → ${diff.afterDisplay})`
      if (diff.beforeQualified !== diff.afterQualified) {
        msg += diff.afterQualified ? '，恢复有效' : '，标记无效'
      }
    }
    ElMessage.success(msg)
  }
  refreshPreview()
}

const stopwatchTime = ref(0)
const stopwatchRunning = ref(false)
const lapTimes = ref<number[]>([])
let stopwatchInterval: number | null = null

function startStopwatch() {
  stopwatchRunning.value = true
  const startTime = Date.now() - stopwatchTime.value * 1000
  stopwatchInterval = window.setInterval(() => {
    stopwatchTime.value = (Date.now() - startTime) / 1000
  }, 10)
}

function pauseStopwatch() {
  stopwatchRunning.value = false
  if (stopwatchInterval) {
    clearInterval(stopwatchInterval)
    stopwatchInterval = null
  }
}

function lapTime() {
  lapTimes.value.unshift(stopwatchTime.value)
}

function resetStopwatch() {
  pauseStopwatch()
  stopwatchTime.value = 0
  lapTimes.value = []
}

function formatStopwatch(seconds: number) {
  const totalMs = Math.floor(seconds * 1000)
  const m = Math.floor(totalMs / 60000)
  const s = Math.floor((totalMs % 60000) / 1000)
  const ms = totalMs % 1000
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`
}

function useLapTime(time: number) {
  if (currentEntries.value.length === 0) return
  const emptyEntry = currentEntries.value.find(e => !e.tempScore)
  if (emptyEntry) {
    emptyEntry.tempScore = formatScoreForInput(time)
  }
}

onUnmounted(() => {
  if (stopwatchInterval) clearInterval(stopwatchInterval)
})

const previewRankings = ref<any[]>([])

function refreshPreview() {
  if (!selectedEvent.value || !selectForm.group) {
    previewRankings.value = []
    return
  }
  const ranked = scoreStore.calculateGroupRankings(
    selectForm.eventId,
    selectForm.round,
    selectForm.group
  )
  previewRankings.value = ranked.map(s => {
    const entry = eventStore.eventEntries.find(ee => ee.id === s.eventEntryId)
    return {
      ...s,
      athleteName: entry?.athlete.name || '',
      team: entry?.athlete.team || ''
    }
  })
}

watch([() => selectForm.eventId, () => selectForm.round, () => selectForm.group], () => {
  refreshPreview()
})

function getRankTagType(rank: number) {
  if (rank === 1) return 'warning'
  if (rank === 2) return 'info'
  if (rank === 3) return 'danger'
  return ''
}
</script>

<style scoped>
.score-entry-layout {
  display: grid;
  grid-template-columns: 1fr 420px;
  gap: 20px;
  align-items: start;
}

@media (max-width: 1200px) {
  .score-entry-layout {
    grid-template-columns: 1fr;
  }
}

.entry-panel {
  min-width: 0;
}

.preview-panel {
  position: sticky;
  top: 20px;
}

.stopwatch-section {
  background: linear-gradient(135deg, #f0f9ff, #e0f2fe);
  padding: 20px;
  border-radius: 8px;
  border: 1px solid #bae6fd;
}

.stopwatch-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.stopwatch-time {
  font-family: 'Courier New', monospace;
  font-size: 48px;
  font-weight: 700;
  color: #0c4a6e;
  letter-spacing: 4px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.stopwatch-buttons {
  display: flex;
  gap: 12px;
}

.lap-times {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-width: 100%;
  justify-content: center;
}

.lap-item {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
}

.lap-time {
  font-family: 'Courier New', monospace;
  font-size: 14px;
  color: #0c4a6e;
  font-weight: 600;
}
</style>
