<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">
        <el-icon><Rank /></el-icon>
        排名发布
      </h2>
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
                    {{ scores.length }} 人
                  </el-tag>
                </template>
                <el-table :data="sortGroupScores(scores)" stripe size="default">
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
                  <el-table-column prop="resultDisplay" label="成绩" width="120" align="right" />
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
              <el-table v-else :data="getEventRankings(round)" stripe>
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
                <el-table-column prop="resultDisplay" label="成绩" width="120" align="right" />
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
          <el-empty v-if="scoreStore.overallRankings.length === 0" description="暂无排名数据" />
          <el-table v-else :data="scoreStore.overallRankings" stripe>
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
            <el-table-column prop="resultDisplay" label="成绩" width="120" align="right" />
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
          <el-empty v-if="scoreStore.teamScores.length === 0" description="暂无团体积分数据" />
          <el-row v-else :gutter="20" class="mb-20">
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

          <el-table v-if="scoreStore.teamScores.length > 3" :data="scoreStore.teamScores.slice(3)" stripe>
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
        </div>

        <div v-if="scoreStore.teamScores.length > 0" class="card-wrapper mt-16">
          <div class="section-title">各学院详细得分</div>
          <el-collapse>
            <el-collapse-item
              v-for="team in scoreStore.teamScores"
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
                <el-table-column prop="eventName" label="项目" width="160" />
                <el-table-column prop="athleteName" label="运动员" width="100" />
                <el-table-column prop="resultDisplay" label="成绩" width="120" align="right" />
                <el-table-column label="积分" width="80" align="right">
                  <template #default="{ row }">
                    <b>{{ row.points }}</b>
                  </template>
                </el-table-column>
              </el-table>
            </el-collapse-item>
          </el-collapse>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { Rank, Medal, FirstAidKit } from '@element-plus/icons-vue'
import { useEventStore } from '@/stores/event'
import { useScoreStore } from '@/stores/score'
import type { RankingItem, ScoreRecord } from '@/types'

const eventStore = useEventStore()
const scoreStore = useScoreStore()

const activeTab = ref('event')

const filterForm = reactive({
  eventId: '' as string
})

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

function getEventRankings(round: number): RankingItem[] {
  return scoreStore.getEventRankings(filterForm.eventId).filter(r => {
    const scores = scoreStore.scores.filter(
      s => s.eventId === filterForm.eventId && s.athleteId === r.athleteId && s.roundNumber === round
    )
    return scores.length > 0
  })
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

const topThreeTeams = computed(() => scoreStore.teamScores.slice(0, 3))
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
</style>
