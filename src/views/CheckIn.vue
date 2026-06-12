<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">
        <el-icon><Tickets /></el-icon>
        检录管理
      </h2>
    </div>

    <div class="card-wrapper mb-20">
      <el-form :inline="true" :model="selectForm">
        <el-form-item label="选择项目">
          <el-select v-model="selectForm.eventId" placeholder="请选择赛事项目" style="width: 280px" @change="handleEventChange">
            <el-option
              v-for="event in eventStore.activeEvents"
              :key="event.id"
              :label="`${event.name} (${eventStore.statusLabels[event.status]})`"
              :value="event.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="轮次" v-if="selectedEvent">
          <el-select v-model="selectForm.round" style="width: 140px">
            <el-option v-for="r in selectedEvent.rounds" :key="r" :label="'第' + r + '轮'" :value="r" />
          </el-select>
        </el-form-item>
        <el-form-item label="小组" v-if="selectedEvent">
          <el-select v-model="selectForm.group" placeholder="全部小组" clearable style="width: 140px">
            <el-option v-for="g in groupNumbers" :key="g" :label="'第' + g + '组'" :value="g" />
          </el-select>
        </el-form-item>
      </el-form>
    </div>

    <div v-if="selectedEvent && currentEntries.length > 0" class="card-wrapper">
      <div class="flex-between mb-16">
        <div class="section-title" style="margin-bottom: 0">
          {{ selectedEvent.name }} - 第{{ selectForm.round }}轮
          <span v-if="selectForm.group" style="margin-left: 12px; font-size: 14px; color: #606266">
            第{{ selectForm.group }}组
          </span>
        </div>
        <div class="check-in-stats">
          <el-tag type="success" effect="light">
            到场 <b>{{ statusCount.present }}</b>
          </el-tag>
          <el-tag type="warning" effect="light">
            替补 <b>{{ statusCount.substitute }}</b>
          </el-tag>
          <el-tag type="danger" effect="light">
            弃权 <b>{{ statusCount.absent }}</b>
          </el-tag>
          <el-tag type="info" effect="light">
            未检录 <b>{{ statusCount.pending }}</b>
          </el-tag>
          <el-tag type="primary" effect="plain">
            合计 <b>{{ currentEntries.length }}</b>
          </el-tag>
        </div>
      </div>

      <div class="mb-16" v-if="groupedEntriesList.length > 1">
        <el-radio-group v-model="viewMode">
          <el-radio-button value="list">列表视图</el-radio-button>
          <el-radio-button value="group">分组视图</el-radio-button>
        </el-radio-group>
      </div>

      <div v-if="viewMode === 'list' || groupedEntriesList.length <= 1">
        <el-table :data="currentEntries" stripe>
          <el-table-column type="index" label="#" width="50" />
          <el-table-column v-if="selectedEvent.type === 'sprint' || selectedEvent.type === 'relay'" label="道次" width="80">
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
          <el-table-column prop="athlete.studentId" label="学号" width="120" />
          <el-table-column prop="athlete.team" label="学院" min-width="160" />
          <el-table-column label="性别" width="60">
            <template #default="{ row }">
              {{ row.athlete.gender === 'male' ? '男' : '女' }}
            </template>
          </el-table-column>
          <el-table-column label="检录状态" width="160">
            <template #default="{ row }">
              <el-tag :type="getStatusTagType(row.checkInStatus)" effect="dark" size="large">
                {{ getCheckInStatusLabel(row.checkInStatus) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="检录时间" width="180">
            <template #default="{ row }">
              {{ row.checkedInAt ? formatTime(row.checkedInAt) : '-' }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right">
            <template #default="{ row }">
              <el-button-group>
                <el-button
                  :type="row.checkInStatus === 'present' ? 'success' : 'default'"
                  size="small"
                  @click="updateStatus(row.id, 'present')"
                >
                  到场
                </el-button>
                <el-button
                  :type="row.checkInStatus === 'substitute' ? 'warning' : 'default'"
                  size="small"
                  @click="updateStatus(row.id, 'substitute')"
                >
                  替补
                </el-button>
                <el-button
                  :type="row.checkInStatus === 'absent' ? 'danger' : 'default'"
                  size="small"
                  @click="updateStatus(row.id, 'absent')"
                >
                  弃权
                </el-button>
              </el-button-group>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div v-else class="group-view">
        <el-row :gutter="16">
          <el-col :span="12" v-for="item in groupedEntriesList" :key="item.group">
            <div class="group-card">
              <div class="group-header">
                <h4>第{{ item.group }}组</h4>
                <div class="group-stats">
                  <span class="stat-success">
                    <el-icon><Check /></el-icon>
                    {{ item.entries.filter(e => e.checkInStatus === 'present').length }}
                  </span>
                  <span class="stat-warning">
                    <el-icon><User /></el-icon>
                    {{ item.entries.filter(e => e.checkInStatus === 'substitute').length }}
                  </span>
                  <span class="stat-danger">
                    <el-icon><Close /></el-icon>
                    {{ item.entries.filter(e => e.checkInStatus === 'absent').length }}
                  </span>
                  <span class="stat-total">共{{ item.entries.length }}人</span>
                </div>
              </div>
              <div class="group-entries">
                <div
                  v-for="entry in item.entries"
                  :key="entry.id"
                  class="entry-item"
                  :class="'status-' + entry.checkInStatus"
                >
                  <div class="entry-lane" v-if="selectedEvent.type === 'sprint' || selectedEvent.type === 'relay'">
                    {{ entry.laneNumber }}道
                  </div>
                  <div class="entry-info">
                    <div class="entry-name">{{ entry.athlete.name }}</div>
                    <div class="entry-team">{{ entry.athlete.team }} · {{ entry.athlete.studentId }}</div>
                  </div>
                  <div class="entry-actions">
                    <el-button
                      link
                      :type="entry.checkInStatus === 'present' ? 'success' : 'primary'"
                      size="small"
                      @click="updateStatus(entry.id, 'present')"
                    >
                      到场
                    </el-button>
                    <el-button
                      link
                      :type="entry.checkInStatus === 'substitute' ? 'warning' : 'primary'"
                      size="small"
                      @click="updateStatus(entry.id, 'substitute')"
                    >
                      替补
                    </el-button>
                    <el-button
                      link
                      :type="entry.checkInStatus === 'absent' ? 'danger' : 'primary'"
                      size="small"
                      @click="updateStatus(entry.id, 'absent')"
                    >
                      弃权
                    </el-button>
                  </div>
                </div>
              </div>
              <div class="group-actions">
                <el-button size="small" type="success" @click="batchUpdateStatus(item.entries, 'present')">
                  全部到场
                </el-button>
                <el-button size="small" type="danger" @click="batchUpdateStatus(item.entries, 'absent')">
                  全部弃权
                </el-button>
              </div>
            </div>
          </el-col>
        </el-row>
      </div>
    </div>

    <el-empty v-else-if="selectedEvent && currentEntries.length === 0" description="当前轮次暂无参赛运动员，请先在项目管理中添加参赛名单" />
    <el-empty v-else description="请选择赛事项目开始检录" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Tickets, Check, User, Close } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import { useEventStore } from '@/stores/event'
import type { EventEntry, CheckInStatus, SportsEvent } from '@/types'

const eventStore = useEventStore()

const selectForm = reactive({
  eventId: '' as string,
  round: 1 as number,
  group: undefined as number | undefined
})

const viewMode = ref<'list' | 'group'>('group')

const statusLabels: Record<CheckInStatus, string> = {
  pending: '未检录',
  present: '到场',
  substitute: '替补',
  absent: '弃权'
}

function getStatusTagType(status: CheckInStatus) {
  const map: Record<CheckInStatus, 'info' | 'success' | 'warning' | 'danger'> = {
    pending: 'info',
    present: 'success',
    substitute: 'warning',
    absent: 'danger'
  }
  return map[status]
}

function getCheckInStatusLabel(status: CheckInStatus) {
  return statusLabels[status]
}

function formatTime(iso: string) {
  return dayjs(iso).format('YYYY-MM-DD HH:mm:ss')
}

const selectedEvent = computed<SportsEvent | null>(() => {
  if (!selectForm.eventId) return null
  return eventStore.getEventById(selectForm.eventId) || null
})

function handleEventChange() {
  selectForm.round = 1
  selectForm.group = undefined
}

const currentEntries = computed<EventEntry[]>(() => {
  if (!selectForm.eventId) return []
  let entries = eventStore.getEntriesByEventAndRound(selectForm.eventId, selectForm.round)
  if (selectForm.group !== undefined) {
    entries = entries.filter(e => e.groupNumber === selectForm.group)
  }
  return entries.sort((a, b) => {
    if (a.groupNumber !== b.groupNumber) return a.groupNumber - b.groupNumber
    if (a.laneNumber !== undefined && b.laneNumber !== undefined) return a.laneNumber - b.laneNumber
    return a.athlete.name.localeCompare(b.athlete.name)
  })
})

const groupNumbers = computed(() => {
  if (!selectForm.eventId) return []
  const entries = eventStore.getEntriesByEventAndRound(selectForm.eventId, selectForm.round)
  const nums = new Set(entries.map(e => e.groupNumber))
  return Array.from(nums).sort((a, b) => a - b)
})

const statusCount = computed(() => {
  const count = { present: 0, substitute: 0, absent: 0, pending: 0 }
  currentEntries.value.forEach(e => {
    count[e.checkInStatus]++
  })
  return count
})

const groupedEntriesList = computed<Array<{ group: number; entries: EventEntry[] }>>(() => {
  const map = new Map<number, EventEntry[]>()
  currentEntries.value.forEach(e => {
    if (!map.has(e.groupNumber)) map.set(e.groupNumber, [])
    map.get(e.groupNumber)!.push(e)
  })
  return Array.from(map.entries()).map(([group, entries]) => ({ group, entries }))
})

function updateStatus(entryId: string, status: CheckInStatus) {
  eventStore.updateCheckInStatus(entryId, status)
  ElMessage.success(`已标记为"${statusLabels[status]}"`)
}

function batchUpdateStatus(entries: EventEntry[], status: CheckInStatus) {
  entries.forEach(e => updateStatus(e.id, status))
}
</script>

<style scoped>
.check-in-stats {
  display: flex;
  gap: 10px;
}

.check-in-stats .el-tag {
  font-size: 13px;
  padding: 4px 12px;
}

.check-in-stats b {
  margin-left: 4px;
}

.group-view {
  margin-top: 8px;
}

.group-card {
  background: #fafbfc;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  margin-bottom: 16px;
  overflow: hidden;
}

.group-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: linear-gradient(90deg, #ecf5ff, #d9ecff);
  border-bottom: 1px solid #ebeef5;
}

.group-header h4 {
  margin: 0;
  color: #409eff;
  font-size: 15px;
}

.group-stats {
  display: flex;
  gap: 16px;
  font-size: 13px;
}

.group-stats span {
  display: flex;
  align-items: center;
  gap: 4px;
}

.stat-success { color: #67c23a; }
.stat-warning { color: #e6a23c; }
.stat-danger { color: #f56c6c; }
.stat-total { color: #909399; margin-left: 8px; padding-left: 8px; border-left: 1px solid #dcdfe6; }

.group-entries {
  padding: 8px;
}

.entry-item {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  border-radius: 6px;
  margin-bottom: 6px;
  background: #fff;
  border: 1px solid #ebeef5;
  transition: all 0.2s;
}

.entry-item:hover {
  border-color: #c0c4cc;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04);
}

.entry-item.status-present {
  border-left: 4px solid #67c23a;
  background: #f0f9eb;
}

.entry-item.status-substitute {
  border-left: 4px solid #e6a23c;
  background: #fdf6ec;
}

.entry-item.status-absent {
  border-left: 4px solid #f56c6c;
  background: #fef0f0;
  opacity: 0.7;
}

.entry-lane {
  width: 56px;
  height: 36px;
  background: #e6a23c;
  color: #fff;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  margin-right: 14px;
  flex-shrink: 0;
}

.entry-info {
  flex: 1;
  min-width: 0;
}

.entry-name {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.entry-team {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}

.entry-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.group-actions {
  padding: 10px 16px;
  border-top: 1px solid #ebeef5;
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  background: #fff;
}
</style>
