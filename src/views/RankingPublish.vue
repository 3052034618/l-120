<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">
        <el-icon><Rank /></el-icon>
        排名发布
      </h2>
      <el-dropdown @command="handleExport" style="margin-left: auto">
        <el-button type="success" :icon="Download">
          赛果导出 <el-icon class="el-icon--right"><ArrowDown /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="event">导出项目排名</el-dropdown-item>
            <el-dropdown-item command="overall">导出总排名</el-dropdown-item>
            <el-dropdown-item command="team">导出团体总分</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <el-tabs v-model="activeTab" type="card" class="ranking-tabs">
      <el-tab-pane label="项目排名" name="event">
        <div class="card-wrapper">
          <el-form :inline="true" :model="filterForm">
            <el-form-item label="选择项目">
              <el-select v-model="filterForm.eventId" placeholder="请选择赛事项目" style="width: 280px" clearable>
                <el-option
                  v-for="event in eventStore.events.filter(e => e.status !== 'draft')"
                  :key="event.id"
                  :label="event.name"
                  :value="event.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="筛选学院">
              <el-select v-model="filterForm.teamFilter" placeholder="全部学院" clearable style="width: 200px">
                <el-option v-for="team in allTeams" :key="team" :label="team" :value="team" />
              </el-select>
            </el-form-item>
          </el-form>
        </div>

        <div v-if="filterForm.eventId" class="mt-16">
          <div v-for="round in roundList" :key="round" class="card-wrapper mb-20">
            <div class="section-title">
              第{{ round }}轮排名
              <span v-if="selectedEvent" style="margin-left: 12px; font-size: 13px; font-weight: normal; color: #606266">
                {{ selectedEvent.name }}
              </span>
            </div>

            <el-collapse v-if="getRoundGroups(round).size > 1">
              <el-collapse-item
                v-for="[group, scores] in Array.from(getRoundGroups(round).entries())"
                :key="group"
                :name="group"
              >
                <template #title>
                  <span style="font-weight: 600">第{{ group }}组</span>
                  <el-tag style="margin-left: 12px" type="info" size="small">
                    {{ filterGroupByTeam(scores).length }} 人
                  </el-tag>
                </template>
                <el-table :data="filterGroupByTeam(sortGroupScores(scores))" stripe size="default">
                  <el-table-column label="名次" width="80">
                    <template #default="{ $index }">
                      <el-tag :type="getRankTagType($index + 1)" effect="dark" size="large">
                        {{ $index + 1 }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="道次" width="80" v-if="selectedEvent && isTimedEvent">
                    <template #default="{ row }">
                      {{ row.laneNumber }}道
                    </template>
                  </el-table-column>
                  <el-table-column prop="athleteName" label="姓名" width="110" />
                  <el-table-column prop="team" label="学院" min-width="160" />
                  <el-table-column label="成绩" width="140" align="right">
                    <template #default="{ row }">
                      <span>{{ row.resultDisplay }}</span>
                      <el-tag
                        v-if="getCorrectionForScore(row.id)"
                        type="warning"
                        size="small"
                        effect="dark"
                        class="correction-badge"
                        @click="openCorrectionDetail(getCorrectionForScore(row.id)!)"
                      >
                        更正
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column v-if="selectedEvent && (selectedEvent.type === 'sprint' || selectedEvent.type === 'longJump')" label="风速" width="90">
                    <template #default="{ row }">
                      <span v-if="row.windSpeed !== undefined">
                        {{ row.windSpeed > 0 ? '+' : '' }}{{ row.windSpeed.toFixed(1) }} m/s
                      </span>
                      <span v-else>-</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="犯规" width="70">
                    <template #default="{ row }">
                      <span v-if="row.foulCount">{{ row.foulCount }}</span>
                      <span v-else>-</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="状态" width="80">
                    <template #default="{ row }">
                      <el-tag v-if="row.isQualified" type="success" size="small">有效</el-tag>
                      <el-tag v-else type="danger" size="small">无效</el-tag>
                    </template>
                  </el-table-column>
                </el-table>
              </el-collapse-item>
            </el-collapse>

            <div v-else>
              <el-empty v-if="getEventRankings(round).length === 0" description="暂无成绩数据" :image-size="80" />
              <el-table v-else :data="filterRankingsByTeam(getEventRankings(round))" stripe>
                <el-table-column label="名次" width="80">
                  <template #default="{ row }">
                    <el-tag :type="getRankTagType(row.rank)" effect="dark" size="large">
                      {{ row.rank }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="小组" width="90">
                  <template #default="{ row }">
                    <el-tag type="info" size="small">第{{ getGroupNumber(row, round) }}组</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="道次" width="80" v-if="selectedEvent && isTimedEvent">
                  <template #default="{ row }">
                    {{ getLaneNumber(row, round) }}道
                  </template>
                </el-table-column>
                <el-table-column prop="athleteName" label="姓名" width="110" />
                <el-table-column prop="team" label="学院" min-width="160" />
                <el-table-column label="成绩" width="140" align="right">
                  <template #default="{ row }">
                    <span>{{ row.resultDisplay }}</span>
                    <el-tag
                      v-if="getCorrectionForRanking(row)"
                        type="warning"
                        size="small"
                        effect="dark"
                        class="correction-badge"
                        @click="openCorrectionDetail(getCorrectionForRanking(row)!)"
                      >
                        更正
                      </el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="积分" width="90" align="right">
                  <template #default="{ row }">
                    <el-tag v-if="row.points > 0" type="warning" effect="dark">{{ row.points }}分</el-tag>
                    <span v-else class="no-points">-</span>
                  </template>
                </el-table-column>
                <el-table-column label="备注" min-width="140">
                  <template #default="{ row }">
                    {{ getRemark(row, round) }}
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </div>

        <el-empty v-else description="请选择赛事项目查看排名" />
      </el-tab-pane>

      <el-tab-pane label="总排名" name="overall">
        <div class="card-wrapper">
          <div class="section-title">全项目综合排名</div>
          <el-form :inline="true" style="margin-bottom: 12px">
            <el-form-item label="筛选项目">
              <el-select v-model="overallFilter.eventId" placeholder="全部项目" clearable style="width: 220px">
                <el-option
                  v-for="event in eventStore.events.filter(e => e.status !== 'draft')"
                  :key="event.id"
                  :label="event.name"
                  :value="event.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="筛选学院">
              <el-select v-model="overallFilter.team" placeholder="全部学院" clearable style="width: 200px">
                <el-option v-for="team in allTeams" :key="team" :label="team" :value="team" />
              </el-select>
            </el-form-item>
          </el-form>
          <el-empty v-if="filteredOverallRankings.length === 0" description="暂无排名数据" />
          <el-table v-else :data="filteredOverallRankings" stripe>
            <el-table-column label="名次" width="80">
              <template #default="{ row }">
                <el-tag :type="getRankTagType(row.rank)" effect="dark" size="large">
                  {{ row.rank }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="eventName" label="项目" width="160" />
            <el-table-column prop="athleteName" label="姓名" width="110" />
            <el-table-column prop="team" label="学院" min-width="160" />
            <el-table-column label="成绩" width="140" align="right">
              <template #default="{ row }">
                <span>{{ row.resultDisplay }}</span>
                <el-tag
                  v-if="getCorrectionForRanking(row)"
                  type="warning"
                  size="small"
                  effect="dark"
                  class="correction-badge"
                  @click="openCorrectionDetail(getCorrectionForRanking(row)!)"
                >
                  更正
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="积分" width="100" align="right">
              <template #default="{ row }">
                <el-tag v-if="row.points > 0" type="warning" effect="dark">{{ row.points }} 分</el-tag>
                <span v-else class="no-points">-</span>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <el-tab-pane label="团体总分" name="team">
        <div class="card-wrapper">
          <div class="section-title">团体积分榜</div>
          <el-form :inline="true" style="margin-bottom: 12px">
            <el-form-item label="筛选学院">
              <el-select v-model="teamFilter" placeholder="全部学院" clearable style="width: 200px">
                <el-option v-for="team in allTeams" :key="team" :label="team" :value="team" />
              </el-select>
            </el-form-item>
          </el-form>
          <el-empty v-if="filteredTeamScores.length === 0" description="暂无团体积分数据" />
          <template v-else>
            <el-row :gutter="20" class="mb-20">
              <el-col :span="8" v-for="(team, idx) in topThreeTeams" :key="team.team">
                <div class="podium-card" :class="'podium-' + (idx + 1)">
                  <div class="podium-rank">
                    <el-icon :size="32"><Medal /></el-icon>
                    <span>第{{ idx + 1 }}名</span>
                  </div>
                  <div class="podium-team">{{ team.team }}</div>
                  <div class="podium-points">
                    <span class="points-num">{{ team.totalPoints }}</span>
                    <span class="points-unit">分</span>
                  </div>
                  <div class="podium-medals">
                    <el-tag type="warning" effect="dark">
                      <el-icon><FirstAidKit /></el-icon>
                      {{ team.goldCount }}
                    </el-tag>
                    <el-tag type="info" effect="dark">
                      <el-icon><FirstAidKit /></el-icon>
                      {{ team.silverCount }}
                    </el-tag>
                    <el-tag type="danger" effect="dark">
                      <el-icon><FirstAidKit /></el-icon>
                      {{ team.bronzeCount }}
                    </el-tag>
                  </div>
                </div>
              </el-col>
            </el-row>

            <el-table v-if="filteredTeamScores.length > 3" :data="filteredTeamScores.slice(3)" stripe>
              <el-table-column label="名次" width="80">
                <template #default="{ $index }">
                  <el-tag type="info" size="large">{{ $index + 4 }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="team" label="学院" min-width="200" />
              <el-table-column label="金牌" width="80" align="center">
                <template #default="{ row }">
                  <el-tag type="warning">{{ row.goldCount }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="银牌" width="80" align="center">
                <template #default="{ row }">
                  <el-tag type="info">{{ row.silverCount }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="铜牌" width="80" align="center">
                <template #default="{ row }">
                  <el-tag type="danger">{{ row.bronzeCount }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="总积分" width="120" align="right">
                <template #default="{ row }">
                  <span class="total-points">{{ row.totalPoints }}</span>
                </template>
              </el-table-column>
            </el-table>
          </template>
        </div>

        <div v-if="filteredTeamScores.length > 0" class="card-wrapper mt-16">
          <div class="section-title">各学院得分明细</div>
          <el-collapse>
            <el-collapse-item
              v-for="team in filteredTeamScores"
              :key="team.team"
              :name="team.team"
            >
              <template #title>
                <span style="font-weight: 600">{{ team.team }}</span>
                <el-tag style="margin-left: 12px" type="warning" effect="dark">
                  {{ team.totalPoints }} 分
                </el-tag>
              </template>
              <el-table :data="team.details" size="small" stripe>
                <el-table-column label="名次" width="70">
                  <template #default="{ row }">
                    <el-tag :type="getRankTagType(row.rank)" size="small">{{ row.rank }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="eventName" label="项目" min-width="140" />
                <el-table-column prop="athleteName" label="运动员" width="100" />
                <el-table-column label="成绩" width="130" align="right">
                  <template #default="{ row }">
                    <span>{{ row.resultDisplay }}</span>
                    <el-tag
                      v-if="getCorrectionForRanking(row)"
                      type="warning"
                      size="small"
                      effect="dark"
                      class="correction-badge-sm"
                      @click="openCorrectionDetail(getCorrectionForRanking(row)!)"
                    >
                      更正
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="积分" width="80" align="right">
                  <template #default="{ row }">
                    <b>{{ row.points }}</b>
                  </template>
                </el-table-column>
                <el-table-column label="有效性" width="80" align="center">
                  <template #default="{ row }">
                    <el-tag type="success" size="small">有效</el-tag>
                  </template>
                </el-table-column>
              </el-table>
            </el-collapse-item>
          </el-collapse>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="correctionDetailVisible" title="成绩更正详情" width="520px" destroy-on-close>
      <div v-if="currentCorrection" class="correction-detail-content">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="异常类型">
            <el-tag type="primary" effect="dark">成绩更正</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="关联项目">{{ currentCorrection.eventName }}</el-descriptions-item>
          <el-descriptions-item label="处理人">{{ currentCorrection.handler || '-' }}</el-descriptions-item>
          <el-descriptions-item label="处理时间">
            {{ currentCorrection.handledAt ? formatTime(currentCorrection.handledAt) : '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="处理说明">
            <div style="white-space: pre-wrap">{{ currentCorrection.resolution || '-' }}</div>
          </el-descriptions-item>
        </el-descriptions>

        <div v-if="currentCorrection.correctionDiff" class="correction-diff-card">
          <div class="diff-title">成绩变更</div>
          <div class="diff-row">
            <span class="diff-label">更正前：</span>
            <el-tag type="danger" effect="plain">{{ currentCorrection.correctionDiff.beforeDisplay }}</el-tag>
            <span style="margin-left: 6px; font-size: 12px">
              {{ currentCorrection.correctionDiff.beforeQualified ? '有效' : '无效' }}
            </span>
          </div>
          <el-icon style="color: #909399; margin: 4px 0"><ArrowDown /></el-icon>
          <div class="diff-row">
            <span class="diff-label">更正后：</span>
            <el-tag type="success" effect="dark">{{ currentCorrection.correctionDiff.afterDisplay }}</el-tag>
            <span style="margin-left: 6px; font-size: 12px">
              {{ currentCorrection.correctionDiff.afterQualified ? '有效' : '无效' }}
            </span>
          </div>
          <div class="diff-row diff-delta">
            <span class="diff-label">差异：</span>
            <span :class="getDeltaClass(currentCorrection.correctionDiff)">
              {{ getDeltaText(currentCorrection.correctionDiff) }}
            </span>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { Rank, Medal, FirstAidKit, Download, ArrowDown } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import { useEventStore } from '@/stores/event'
import { useScoreStore } from '@/stores/score'
import { useExceptionStore } from '@/stores/exception'
import { useAthleteStore } from '@/stores/athlete'
import type { RankingItem, ScoreRecord, ExceptionRecord, ScoreCorrectionDiff } from '@/types'

const eventStore = useEventStore()
const scoreStore = useScoreStore()
const exceptionStore = useExceptionStore()
const athleteStore = useAthleteStore()

const activeTab = ref('event')

const filterForm = reactive({
  eventId: '' as string,
  teamFilter: '' as string
})

const overallFilter = reactive({
  eventId: '' as string,
  team: '' as string
})

const teamFilter = ref('')

const allTeams = computed(() => athleteStore.allTeams)

const selectedEvent = computed(() => {
  if (!filterForm.eventId) return null
  return eventStore.getEventById(filterForm.eventId)
})

const isTimedEvent = computed(() => {
  return selectedEvent.value?.scoringMethod === 'time'
})

const roundList = computed(() => {
  if (!selectedEvent.value) return []
  return Array.from({ length: selectedEvent.value.rounds }, (_, i) => i + 1)
})

function getRoundGroups(round: number) {
  const groups = new Map<number, ScoreRecord[]>()
  if (!filterForm.eventId) return groups

  const scores = scoreStore.getScoresByEventAndRound(filterForm.eventId, round)
  const athleteBests = new Map<string, ScoreRecord>()

  scores.forEach(score => {
    if (!score.isQualified) return
    const existing = athleteBests.get(score.athleteId)
    if (!existing) {
      athleteBests.set(score.athleteId, score)
    } else {
      const isBetter = isTimedEvent.value
        ? score.result < existing.result
        : score.result > existing.result
      if (isBetter) {
        athleteBests.set(score.athleteId, score)
      }
    }
  })

  athleteBests.forEach(score => {
    const group = score.groupNumber
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group)!.push(score)
  })

  return groups
}

function sortGroupScores(scores: ScoreRecord[]) {
  return [...scores].sort((a, b) => {
    return isTimedEvent.value ? a.result - b.result : b.result - a.result
  }).map(s => {
    const entry = eventStore.eventEntries.find(ee => ee.id === s.eventEntryId)
    return {
      ...s,
      athleteName: entry?.athlete.name || '',
      team: entry?.athlete.team || ''
    }
  })
}

function filterGroupByTeam(scores: { athleteName: string; team: string }[]) {
  if (!filterForm.teamFilter) return scores
  return scores.filter(s => s.team === filterForm.teamFilter)
}

function getEventRankings(round: number): RankingItem[] {
  return scoreStore.getEventRankings(filterForm.eventId).filter(r => {
    const scores = scoreStore.scores.filter(
      s => s.eventId === filterForm.eventId && s.athleteId === r.athleteId && s.roundNumber === round
    )
    return scores.length > 0
  })
}

function filterRankingsByTeam(rankings: RankingItem[]) {
  if (!filterForm.teamFilter) return rankings
  return rankings.filter(r => r.team === filterForm.teamFilter)
}

function getGroupNumber(ranking: RankingItem, round: number) {
  const score = scoreStore.scores.find(
    s => s.eventId === ranking.eventId && s.athleteId === ranking.athleteId && s.roundNumber === round
  )
  return score?.groupNumber || '-'
}

function getLaneNumber(ranking: RankingItem, round: number) {
  const score = scoreStore.scores.find(
    s => s.eventId === ranking.eventId && s.athleteId === ranking.athleteId && s.roundNumber === round
  )
  return score?.laneNumber || '-'
}

function getRemark(ranking: RankingItem, round: number) {
  const score = scoreStore.scores.find(
    s => s.eventId === ranking.eventId && s.athleteId === ranking.athleteId && s.roundNumber === round
  )
  return score?.remark || '-'
}

function getRankTagType(rank: number) {
  if (rank === 1) return 'warning'
  if (rank === 2) return 'info'
  if (rank === 3) return 'danger'
  return ''
}

const topThreeTeams = computed(() => filteredTeamScores.value.slice(0, 3))

const filteredOverallRankings = computed(() => {
  let data = scoreStore.overallRankings
  if (overallFilter.eventId) {
    data = data.filter(r => r.eventId === overallFilter.eventId)
  }
  if (overallFilter.team) {
    data = data.filter(r => r.team === overallFilter.team)
  }
  return data
})

const filteredTeamScores = computed(() => {
  if (!teamFilter.value) return scoreStore.teamScores
  return scoreStore.teamScores.filter(t => t.team === teamFilter.value)
})

function getCorrectionForScore(scoreId: string): ExceptionRecord | undefined {
  return exceptionStore.records.find(
    r => r.type === 'correction' && r.relatedScoreId === scoreId && r.correctionDiff
  )
}

function getCorrectionForRanking(ranking: RankingItem): ExceptionRecord | undefined {
  const score = scoreStore.scores.find(
    s => s.eventId === ranking.eventId && s.athleteId === ranking.athleteId && s.isQualified
  )
  if (!score) return undefined
  return getCorrectionForScore(score.id)
}

const correctionDetailVisible = ref(false)
const currentCorrection = ref<ExceptionRecord | null>(null)

function openCorrectionDetail(record: ExceptionRecord) {
  currentCorrection.value = record
  correctionDetailVisible.value = true
}

function formatTime(iso: string) {
  return dayjs(iso).format('YYYY-MM-DD HH:mm:ss')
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
  if (delta === 0) return '成绩未变'
  let direction: string
  if (isDistance) {
    direction = diff.afterResult > diff.beforeResult ? '更远' : '更近'
  } else {
    direction = diff.afterResult < diff.beforeResult ? '更快' : '更慢'
  }
  return `${direction} ${delta.toFixed(2)} ${unit}`
}

function handleExport(command: string) {
  if (command === 'event') exportEventRankings()
  else if (command === 'overall') exportOverallRankings()
  else if (command === 'team') exportTeamScores()
}

function exportEventRankings() {
  if (!filterForm.eventId) {
    return
  }
  const event = selectedEvent.value
  if (!event) return

  let html = buildPrintHeader(`${event.name} - 项目排名`)
  html += '<table><thead><tr><th>名次</th><th>小组</th><th>姓名</th><th>学院</th><th>成绩</th><th>积分</th><th>备注</th></tr></thead><tbody>'

  roundList.value.forEach(round => {
    const rankings = filterRankingsByTeam(getEventRankings(round))
    if (roundList.value.length > 1) {
      html += `<tr><td colspan="7" style="font-weight:bold;background:#f5f7fa">第${round}轮</td></tr>`
    }
    rankings.forEach(r => {
      const groupNum = getGroupNumber(r, round)
      const remark = getRemark(r, round)
      html += `<tr><td>${r.rank}</td><td>第${groupNum}组</td><td>${r.athleteName}</td><td>${r.team}</td><td>${r.resultDisplay}</td><td>${r.points}</td><td>${remark}</td></tr>`
    })
  })

  html += '</tbody></table>'
  html += buildPrintFooter()
  openPrintWindow(html)
}

function exportOverallRankings() {
  const data = filteredOverallRankings.value
  if (data.length === 0) return

  let html = buildPrintHeader('全项目综合排名')
  html += '<table><thead><tr><th>名次</th><th>项目</th><th>姓名</th><th>学院</th><th>成绩</th><th>积分</th></tr></thead><tbody>'

  data.forEach(r => {
    html += `<tr><td>${r.rank}</td><td>${r.eventName}</td><td>${r.athleteName}</td><td>${r.team}</td><td>${r.resultDisplay}</td><td>${r.points}</td></tr>`
  })

  html += '</tbody></table>'
  html += buildPrintFooter()
  openPrintWindow(html)
}

function exportTeamScores() {
  const data = filteredTeamScores.value
  if (data.length === 0) return

  let html = buildPrintHeader('团体积分榜')
  html += '<table><thead><tr><th>名次</th><th>学院</th><th>金牌</th><th>银牌</th><th>铜牌</th><th>总积分</th></tr></thead><tbody>'

  data.forEach((t, idx) => {
    html += `<tr><td>${idx + 1}</td><td>${t.team}</td><td>${t.goldCount}</td><td>${t.silverCount}</td><td>${t.bronzeCount}</td><td>${t.totalPoints}</td></tr>`
  })

  html += '</tbody></table>'

  data.forEach(team => {
    html += `<h3 style="margin-top:24px">${team.team} 得分明细</h3>`
    html += '<table><thead><tr><th>名次</th><th>项目</th><th>运动员</th><th>成绩</th><th>积分</th></tr></thead><tbody>'
    team.details.forEach(d => {
      html += `<tr><td>${d.rank}</td><td>${d.eventName}</td><td>${d.athleteName}</td><td>${d.resultDisplay}</td><td>${d.points}</td></tr>`
    })
    html += '</tbody></table>'
  })

  html += buildPrintFooter()
  openPrintWindow(html)
}

function buildPrintHeader(title: string) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
<style>
  body { font-family: "Microsoft YaHei", sans-serif; padding: 20px; }
  h1 { text-align: center; font-size: 22px; margin-bottom: 4px; }
  .print-sub { text-align: center; color: #666; font-size: 13px; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
  th, td { border: 1px solid #333; padding: 6px 10px; text-align: center; font-size: 14px; }
  th { background: #f5f7fa; font-weight: bold; }
  tr:nth-child(even) { background: #fafafa; }
  .footer { text-align: right; color: #999; font-size: 12px; margin-top: 20px; }
</style></head><body>
<h1>${title}</h1>
<div class="print-sub">导出时间：${dayjs().format('YYYY-MM-DD HH:mm:ss')}</div>`
}

function buildPrintFooter() {
  return '<div class="footer">智慧体育赛事计分系统</div></body></html>'
}

function openPrintWindow(html: string) {
  const win = window.open('', '_blank')
  if (win) {
    win.document.write(html)
    win.document.close()
    win.onload = () => {
      win.print()
    }
  }
}
</script>

<style scoped>
.ranking-tabs :deep(.el-tabs__header) {
  margin-bottom: 20px;
}

.ranking-tabs :deep(.el-tabs__item) {
  font-size: 15px;
  padding: 0 24px;
  height: 44px;
  line-height: 44px;
}

.podium-card {
  border-radius: 12px;
  padding: 24px;
  text-align: center;
  color: #fff;
  position: relative;
  overflow: hidden;
  min-height: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 10px;
}

.podium-card::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 120px;
  height: 120px;
  opacity: 0.1;
  background: radial-gradient(circle, #fff 0%, transparent 70%);
}

.podium-1 {
  background: linear-gradient(135deg, #f59e0b, #d97706);
  box-shadow: 0 8px 24px rgba(245, 158, 11, 0.4);
}

.podium-2 {
  background: linear-gradient(135deg, #64748b, #475569);
  box-shadow: 0 8px 24px rgba(100, 116, 139, 0.4);
}

.podium-3 {
  background: linear-gradient(135deg, #92400e, #78350f);
  box-shadow: 0 8px 24px rgba(146, 64, 14, 0.4);
}

.podium-rank {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  opacity: 0.9;
}

.podium-team {
  font-size: 20px;
  font-weight: 700;
  margin: 4px 0;
}

.podium-points {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.points-num {
  font-size: 42px;
  font-weight: 800;
  line-height: 1;
}

.points-unit {
  font-size: 16px;
  opacity: 0.85;
}

.podium-medals {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.podium-medals .el-tag {
  padding: 4px 10px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.total-points {
  font-size: 20px;
  font-weight: 700;
  color: #f59e0b;
}

.no-points {
  color: #c0c4cc;
}

.correction-badge {
  margin-left: 6px;
  cursor: pointer;
  vertical-align: middle;
}

.correction-badge-sm {
  margin-left: 4px;
  cursor: pointer;
  vertical-align: middle;
}

.correction-detail-content {
  padding: 4px 0;
}

.correction-diff-card {
  margin-top: 16px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 8px;
}

.diff-title {
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 12px;
  color: #303133;
}

.diff-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.diff-label {
  color: #606266;
  font-size: 13px;
  min-width: 80px;
}

.diff-delta span {
  font-weight: 600;
  font-size: 13px;
}

.delta-improved { color: #67c23a; }
.delta-worse { color: #f56c6c; }
.delta-neutral { color: #909399; }
</style>
