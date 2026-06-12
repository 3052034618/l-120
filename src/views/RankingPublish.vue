<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">
        <el-icon><Rank /></el-icon>
        排名发布
      </h2>
      <div style="margin-left: auto; display: flex; align-items: center; gap: 12px">
        <el-tag v-if="selectedEvent?.locked" type="warning" effect="dark">
          <el-icon style="margin-right: 4px"><Lock /></el-icon>
          项目已锁定
        </el-tag>
        <el-dropdown @command="handleExport">
          <el-button type="success" :icon="Download">
            赛果导出 <el-icon class="el-icon--right"><ArrowDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="event" v-if="activeTab === 'event'">导出项目排名</el-dropdown-item>
              <el-dropdown-item command="overall" v-if="activeTab === 'overall'">导出总排名</el-dropdown-item>
              <el-dropdown-item command="team" v-if="activeTab === 'team'">导出团体总分</el-dropdown-item>
              <el-dropdown-item command="correction" v-if="activeTab === 'correction'">导出更正记录</el-dropdown-item>
              <el-dropdown-item command="report" v-if="activeTab === 'stats'">导出赛事总报表</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <el-tabs v-model="activeTab" type="card" class="ranking-tabs">
      <el-tab-pane label="项目排名" name="event">
        <div class="card-wrapper">
          <el-form :inline="true" :model="filterForm">
            <el-form-item label="选择项目">
              <el-select v-model="filterForm.eventId" placeholder="请选择赛事项目" style="width: 280px" clearable @change="handleEventChange">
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
            <el-form-item label="显示视图">
              <el-radio-group v-model="eventViewMode" size="default">
                <el-radio-button value="rank">排名视图</el-radio-button>
                <el-radio-button value="verify">核对视图</el-radio-button>
              </el-radio-group>
            </el-form-item>
          </el-form>
        </div>

        <div v-if="filterForm.eventId" class="mt-16">
          <template v-if="eventViewMode === 'rank'">
            <div v-for="round in roundList" :key="round" class="card-wrapper mb-20">
              <div class="section-title">
                第{{ round }}轮排名
                <span v-if="selectedEvent" style="margin-left: 12px; font-size: 13px; font-weight: normal; color: #606266">
                  {{ selectedEvent.name }}
                </span>
                <el-tag style="margin-left: 12px" type="info" size="small">
                  {{ filterRankingsByTeam(getEventRankings(round)).length }} 人
                </el-tag>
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
                      {{ filterGroupByTeam(enrichScoresWithAthlete(scores)).length }} 人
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
                    <el-table-column label="成绩" width="160" align="right">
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
                  <el-table-column label="成绩" width="160" align="right">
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
          </template>

          <template v-else>
            <div class="card-wrapper">
              <div class="section-title">
                成绩核对视图
                <el-tag style="margin-left: 12px" type="info" size="small">
                  含有效/无效/零分全部记录
                </el-tag>
              </div>
              <el-alert
                type="info"
                :closable="false"
                style="margin-bottom: 16px"
                title="核对视图说明：展示所有录入过的成绩记录，包括无效和零分，便于赛后逐人核对"
              />
              <el-table :data="verifyList" stripe>
                <el-table-column label="序号" width="70" type="index" />
                <el-table-column label="小组" width="80">
                  <template #default="{ row }">
                    <el-tag size="small">第{{ row.groupNumber }}组</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="道次" width="70" v-if="isTimedEvent">
                  <template #default="{ row }">
                    {{ row.laneNumber || '-' }}道
                  </template>
                </el-table-column>
                <el-table-column prop="athleteName" label="姓名" width="110" />
                <el-table-column prop="team" label="学院" min-width="140" />
                <el-table-column label="成绩" width="160" align="right">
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
                <el-table-column label="有效性" width="90">
                  <template #default="{ row }">
                    <el-tag v-if="row.isQualified" type="success" size="small">有效</el-tag>
                    <el-tag v-else type="danger" size="small">无效</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="是否计分" width="90" align="center">
                  <template #default="{ row }">
                    <el-tag v-if="isScoreCounted(row)" type="warning" size="small" effect="dark">是</el-tag>
                    <el-tag v-else type="info" size="small">否</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="不计分原因" min-width="160">
                  <template #default="{ row }">
                    <span v-if="isScoreCounted(row)" style="color: #67c23a">正常计分</span>
                    <span v-else style="color: #909399">{{ getScoreReason(row) }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="积分" width="80" align="right">
                  <template #default="{ row }">
                    <b v-if="isScoreCounted(row) && getPointsForScore(row) > 0">{{ getPointsForScore(row) }}</b>
                    <span v-else style="color: #c0c4cc">-</span>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </template>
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
            <el-table-column label="成绩" width="160" align="right">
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
            <el-form-item label="显示模式">
              <el-radio-group v-model="teamViewMode">
                <el-radio-button value="ranking">积分榜</el-radio-button>
                <el-radio-button value="verify">核对视图</el-radio-button>
              </el-radio-group>
            </el-form-item>
          </el-form>
          <el-empty v-if="filteredTeamScores.length === 0" description="暂无团体积分数据" />
          <template v-else-if="teamViewMode === 'ranking'">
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
                <el-tag style="margin-left: 8px" type="info" size="small">
                  共 {{ team.details.length }} 项计分
                </el-tag>
              </template>

              <el-tabs v-model="getTeamDetailTab(team.team)" size="small" style="margin-bottom: 12px">
                <el-tab-pane label="已计分项目" name="scored" />
                <el-tab-pane :label="'不计分记录 (' + getTeamUncountedCount(team.team) + ')'" name="uncounted" />
              </el-tabs>

              <template v-if="getTeamDetailTab(team.team) === 'scored'">
                <el-table :data="team.details" size="small" stripe>
                  <el-table-column label="名次" width="70">
                    <template #default="{ row }">
                      <el-tag :type="getRankTagType(row.rank)" size="small">{{ row.rank }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="eventName" label="项目" min-width="140" />
                  <el-table-column prop="athleteName" label="运动员" width="100" />
                  <el-table-column label="成绩" width="140" align="right">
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
              </template>

              <template v-else>
                <el-table :data="getTeamUncountedRecords(team.team)" size="small" stripe>
                  <el-table-column label="项目" min-width="140">
                    <template #default="{ row }">
                      {{ getEventName(row.eventId) }}
                    </template>
                  </el-table-column>
                  <el-table-column prop="athleteName" label="运动员" width="100" />
                  <el-table-column label="成绩" width="140" align="right">
                    <template #default="{ row }">
                      <span>{{ row.resultDisplay }}</span>
                      <el-tag
                        v-if="getCorrectionForScore(row.id)"
                        type="warning"
                        size="small"
                        effect="dark"
                        class="correction-badge-sm"
                        @click="openCorrectionDetail(getCorrectionForScore(row.id)!)"
                      >
                        更正
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="有效性" width="80">
                    <template #default="{ row }">
                      <el-tag v-if="row.isQualified" type="success" size="small">有效</el-tag>
                      <el-tag v-else type="danger" size="small">无效</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="不计分原因" min-width="180">
                    <template #default="{ row }">
                      {{ getScoreReason(row) }}
                    </template>
                  </el-table-column>
                </el-table>
              </template>
            </el-collapse-item>
          </el-collapse>
        </div>
      </el-tab-pane>

      <el-tab-pane label="更正记录" name="correction">
        <div class="card-wrapper">
          <div class="section-title">成绩更正记录</div>
          <el-alert
            type="info"
            :closable="false"
            style="margin-bottom: 16px"
            title="查看所有经异常处理更正过的成绩记录，无论是否参与排名"
          />
          <el-form :inline="true" style="margin-bottom: 12px">
            <el-form-item label="筛选项目">
              <el-select v-model="correctionFilter.eventId" placeholder="全部项目" clearable style="width: 220px">
                <el-option
                  v-for="event in eventStore.events.filter(e => e.status !== 'draft')"
                  :key="event.id"
                  :label="event.name"
                  :value="event.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="筛选学院">
              <el-select v-model="correctionFilter.team" placeholder="全部学院" clearable style="width: 200px">
                <el-option v-for="team in allTeams" :key="team" :label="team" :value="team" />
              </el-select>
            </el-form-item>
            <el-form-item label="是否参与排名">
              <el-select v-model="correctionFilter.qualified" placeholder="全部" clearable style="width: 140px">
                <el-option label="参与排名" :value="true" />
                <el-option label="不参与排名" :value="false" />
              </el-select>
            </el-form-item>
          </el-form>
          <el-empty v-if="correctionRecords.length === 0" description="暂无更正记录" />
          <el-table v-else :data="correctionRecords" stripe>
            <el-table-column label="项目" width="160">
              <template #default="{ row }">
                {{ row.eventName }}
              </template>
            </el-table-column>
            <el-table-column label="运动员" width="110">
              <template #default="{ row }">
                {{ row.athleteName }}
              </template>
            </el-table-column>
            <el-table-column label="学院" min-width="140">
              <template #default="{ row }">
                {{ row.team }}
              </template>
            </el-table-column>
            <el-table-column label="更正前成绩" width="140" align="right">
              <template #default="{ row }">
                <el-tag type="danger" effect="plain">{{ row.correctionDiff!.beforeDisplay }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="更正后成绩" width="140" align="right">
              <template #default="{ row }">
                <el-tag type="success" effect="dark">{{ row.correctionDiff!.afterDisplay }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="是否参与排名" width="110" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.correctionDiff?.afterQualified" type="success" size="small">是</el-tag>
                <el-tag v-else type="danger" size="small">否</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="处理人" width="100">
              <template #default="{ row }">
                {{ row.handler || '-' }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="80" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="openCorrectionDetail(row)">查看</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <el-tab-pane label="赛后统计" name="stats">
        <div class="card-wrapper">
          <div class="section-title">
            赛事总报表
            <span style="margin-left: 12px; font-size: 13px; font-weight: normal; color: #606266">
              可直接打印盖章
            </span>
          </div>

          <el-form :inline="true" style="margin-bottom: 16px">
            <el-form-item label="统计范围">
              <el-select v-model="statsFilter.eventId" placeholder="全部项目" clearable style="width: 220px">
                <el-option
                  v-for="event in eventStore.events.filter(e => e.status !== 'draft')"
                  :key="event.id"
                  :label="event.name"
                  :value="event.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="筛选学院">
              <el-select v-model="statsFilter.team" placeholder="全部学院" clearable style="width: 200px">
                <el-option v-for="team in allTeams" :key="team" :label="team" :value="team" />
              </el-select>
            </el-form-item>
          </el-form>

          <el-row :gutter="20" class="mb-20">
            <el-col :span="6">
              <div class="stat-card stat-blue">
                <div class="stat-label">参赛项目</div>
                <div class="stat-value">{{ statsSummary.eventCount }}</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="stat-card stat-green">
                <div class="stat-label">参赛运动员</div>
                <div class="stat-value">{{ statsSummary.athleteCount }}</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="stat-card stat-orange">
                <div class="stat-label">有效成绩</div>
                <div class="stat-value">{{ statsSummary.validScoreCount }}</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="stat-card stat-red">
                <div class="stat-label">异常记录</div>
                <div class="stat-value">{{ statsSummary.exceptionCount }}</div>
              </div>
            </el-col>
          </el-row>

          <div class="mb-20">
            <div class="section-title" style="font-size: 15px; margin-bottom: 12px">奖牌榜（前10名）</div>
            <el-table :data="medalTable" stripe size="default">
              <el-table-column label="排名" width="80">
                <template #default="{ $index }">
                  <el-tag :type="getRankTagType($index + 1)" effect="dark">{{ $index + 1 }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="team" label="学院" min-width="180" />
              <el-table-column label="金牌" width="80" align="center">
                <template #default="{ row }">
                  <el-tag type="warning" effect="dark">{{ row.gold }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="银牌" width="80" align="center">
                <template #default="{ row }">
                  <el-tag type="info" effect="dark">{{ row.silver }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="铜牌" width="80" align="center">
                <template #default="{ row }">
                  <el-tag type="danger" effect="dark">{{ row.bronze }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="奖牌总数" width="100" align="center">
                <template #default="{ row }">
                  <b>{{ row.gold + row.silver + row.bronze }}</b>
                </template>
              </el-table-column>
              <el-table-column label="总积分" width="100" align="right">
                <template #default="{ row }">
                  <span class="total-points">{{ row.totalPoints }}</span>
                </template>
              </el-table-column>
            </el-table>
          </div>

          <el-tabs v-model="statsTab" size="default">
            <el-tab-pane label="按项目汇总" name="byEvent">
              <el-table :data="statsByEvent" stripe>
                <el-table-column prop="name" label="项目" min-width="180" />
                <el-table-column label="参赛人数" width="100" align="center">
                  <template #default="{ row }">
                    {{ row.athleteCount }}
                  </template>
                </el-table-column>
                <el-table-column label="有效成绩" width="100" align="center">
                  <template #default="{ row }">
                    <el-tag type="success" size="small">{{ row.validCount }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="无效成绩" width="100" align="center">
                  <template #default="{ row }">
                    <el-tag type="danger" size="small">{{ row.invalidCount }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="异常记录" width="100" align="center">
                  <template #default="{ row }">
                    <el-tag v-if="row.exceptionCount > 0" type="warning" size="small">{{ row.exceptionCount }}</el-tag>
                    <span v-else style="color: #c0c4cc">-</span>
                  </template>
                </el-table-column>
                <el-table-column label="状态" width="100">
                  <template #default="{ row }">
                    <el-tag :type="getStatusType(row.status)" size="small">
                      {{ getEventStatusLabel(row.status) }}
                    </el-tag>
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>

            <el-tab-pane label="按学院汇总" name="byTeam">
              <el-table :data="statsByTeam" stripe>
                <el-table-column prop="team" label="学院" min-width="180" />
                <el-table-column label="参赛项目" width="100" align="center">
                  <template #default="{ row }">
                    {{ row.eventCount }}
                  </template>
                </el-table-column>
                <el-table-column label="参赛人次" width="100" align="center">
                  <template #default="{ row }">
                    {{ row.athleteCount }}
                  </template>
                </el-table-column>
                <el-table-column label="总积分" width="100" align="right">
                  <template #default="{ row }">
                    <span class="total-points">{{ row.totalPoints }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="金牌" width="70" align="center">
                  <template #default="{ row }">
                    <el-tag type="warning" size="small">{{ row.gold }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="银牌" width="70" align="center">
                  <template #default="{ row }">
                    <el-tag type="info" size="small">{{ row.silver }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="铜牌" width="70" align="center">
                  <template #default="{ row }">
                    <el-tag type="danger" size="small">{{ row.bronze }}</el-tag>
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>

            <el-tab-pane label="异常处理统计" name="exceptions">
              <el-table :data="exceptionStats" stripe>
                <el-table-column label="类型" width="120">
                  <template #default="{ row }">
                    <el-tag :type="getExceptionTypeTag(row.type)" effect="dark">{{ row.label }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="总数" width="80" align="center">
                  <template #default="{ row }">
                    <b>{{ row.total }}</b>
                  </template>
                </el-table-column>
                <el-table-column label="待处理" width="100" align="center">
                  <template #default="{ row }">
                    <el-tag type="warning" size="small">{{ row.pending }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="已批准" width="100" align="center">
                  <template #default="{ row }">
                    <el-tag type="success" size="small">{{ row.approved }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="已驳回" width="100" align="center">
                  <template #default="{ row }">
                    <el-tag type="danger" size="small">{{ row.rejected }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="已解决" width="100" align="center">
                  <template #default="{ row }">
                    <el-tag type="info" size="small">{{ row.resolved }}</el-tag>
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>
          </el-tabs>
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
import dayjs from 'dayjs'
import {
  Rank, Medal, FirstAidKit, Download, ArrowDown, Lock
} from '@element-plus/icons-vue'
import { useEventStore } from '@/stores/event'
import { useScoreStore } from '@/stores/score'
import { useExceptionStore } from '@/stores/exception'
import { useAthleteStore } from '@/stores/athlete'
import type {
  RankingItem, ScoreRecord, ExceptionRecord, ScoreCorrectionDiff, SportsEvent, ExceptionType
} from '@/types'

const eventStore = useEventStore()
const scoreStore = useScoreStore()
const exceptionStore = useExceptionStore()
const athleteStore = useAthleteStore()

const activeTab = ref('event')
const eventViewMode = ref<'rank' | 'verify'>('rank')
const teamViewMode = ref<'ranking' | 'verify'>('ranking')
const statsTab = ref('byEvent')
const teamDetailTabMap = reactive<Record<string, string>>({})

const filterForm = reactive({
  eventId: '' as string,
  teamFilter: '' as string
})

const overallFilter = reactive({
  eventId: '' as string,
  team: '' as string
})

const correctionFilter = reactive({
  eventId: '' as string,
  team: '' as string,
  qualified: undefined as boolean | undefined
})

const statsFilter = reactive({
  eventId: '' as string,
  team: '' as string
})

const teamFilter = ref('')
const allTeams = computed(() => athleteStore.allTeams)

const selectedEvent = computed<SportsEvent | null>(() => {
  if (!filterForm.eventId) return null
  return eventStore.getEventById(filterForm.eventId) || null
})

const isTimedEvent = computed(() => {
  return selectedEvent.value?.scoringMethod === 'time'
})

const roundList = computed(() => {
  if (!selectedEvent.value) return []
  return Array.from({ length: selectedEvent.value.rounds }, (_, i) => i + 1)
})

function handleEventChange() {
  eventViewMode.value = 'rank'
}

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

function enrichScoresWithAthlete(scores: ScoreRecord[]) {
  return scores.map(s => {
    const entry = eventStore.eventEntries.find(ee => ee.id === s.eventEntryId)
    return {
      ...s,
      athleteName: entry?.athlete.name || '',
      team: entry?.athlete.team || ''
    }
  })
}

function sortGroupScores(scores: ScoreRecord[]) {
  return [...enrichScoresWithAthlete(scores)].sort((a, b) => {
    return isTimedEvent.value ? a.result - b.result : b.result - a.result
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
    return scores.length > 0 && scores.some(s => s.isQualified)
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

function getStatusType(status: SportsEvent['status']) {
  const map: Record<SportsEvent['status'], string> = {
    draft: 'info',
    pending: 'warning',
    ongoing: 'primary',
    finished: 'success'
  }
  return map[status]
}

function getEventStatusLabel(s: SportsEvent['status']) {
  return eventStore.statusLabels[s]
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

function isScoreCounted(score: ScoreRecord & { athleteName?: string; team?: string }) {
  if (!score.isQualified) return false
  const rankings = scoreStore.getEventRankings(score.eventId)
  const ranking = rankings.find(r => r.athleteId === (score as any).athleteId)
  if (!ranking) return false
  return ranking.points > 0
}

function getScoreReason(score: ScoreRecord & { athleteName?: string; team?: string }) {
  if (!score.isQualified) {
    if (score.remark && score.remark.includes('更正')) return '成绩更正后标记为无效'
    return '成绩无效（犯规/违规等）'
  }
  const event = eventStore.getEventById(score.eventId)
  if (!event) return '未知原因'
  const rankings = scoreStore.getEventRankings(score.eventId)
  const ranking = rankings.find(r => r.athleteId === (score as any).athleteId)
  if (!ranking || ranking.points === 0) {
    return `排名未进入前${event.scoringRules.length}名，无积分`
  }
  return '正常计分'
}

function getPointsForScore(score: ScoreRecord & { athleteName?: string; team?: string }) {
  if (!score.isQualified) return 0
  const rankings = scoreStore.getEventRankings(score.eventId)
  const ranking = rankings.find(r => r.athleteId === (score as any).athleteId)
  return ranking?.points || 0
}

const verifyList = computed(() => {
  if (!filterForm.eventId) return []
  const allScores: ScoreRecord[] = []
  roundList.value.forEach(round => {
    const scores = scoreStore.getScoresByEventAndRound(filterForm.eventId, round)
    allScores.push(...scores)
  })
  const athleteSet = new Map<string, ScoreRecord>()
  allScores.forEach(score => {
    const key = `${score.athleteId}-${score.roundNumber}`
    const existing = athleteSet.get(key)
    if (!existing) {
      athleteSet.set(key, score)
    } else {
      const isBetter = isTimedEvent.value
        ? score.result < existing.result
        : score.result > existing.result
      if (isBetter) {
        athleteSet.set(key, score)
      }
    }
  })
  const result: (ScoreRecord & { athleteName: string; team: string })[] = []
  athleteSet.forEach(score => {
    const entry = eventStore.eventEntries.find(ee => ee.id === score.eventEntryId)
    result.push({
      ...score,
      athleteName: entry?.athlete.name || '',
      team: entry?.athlete.team || ''
    })
  })
  result.sort((a, b) => {
    if (a.roundNumber !== b.roundNumber) return a.roundNumber - b.roundNumber
    if (a.groupNumber !== b.groupNumber) return a.groupNumber - b.groupNumber
    return isTimedEvent.value ? a.result - b.result : b.result - a.result
  })
  return filterForm.teamFilter ? result.filter(r => r.team === filterForm.teamFilter) : result
})

function getTeamDetailTab(team: string) {
  return teamDetailTabMap[team] || 'scored'
}

function getTeamUncountedCount(team: string) {
  return getTeamUncountedRecords(team).length
}

function getTeamUncountedRecords(team: string) {
  const records: (ScoreRecord & { athleteName: string; team: string; eventName: string })[] = []
  scoreStore.scores.forEach(score => {
    const entry = eventStore.eventEntries.find(ee => ee.id === score.eventEntryId)
    if (!entry || entry.athlete.team !== team) return
    const event = eventStore.getEventById(score.eventId)
    if (!event) return
    if (score.isQualified) {
      const rankings = scoreStore.getEventRankings(score.eventId)
      const ranking = rankings.find(r => r.athleteId === score.athleteId)
      if (ranking && ranking.points > 0) return
    }
    records.push({
      ...score,
      athleteName: entry.athlete.name,
      team: entry.athlete.team,
      eventName: event.name
    })
  })
  return records
}

function getEventName(eventId: string) {
  const event = eventStore.getEventById(eventId)
  return event?.name || '-'
}

interface CorrectionRecordRow extends ExceptionRecord {
  athleteName: string
  team: string
}

const correctionRecords = computed<CorrectionRecordRow[]>(() => {
  const records = exceptionStore.records.filter(
    r => r.type === 'correction' && r.correctionDiff
  ) as CorrectionRecordRow[]

  records.forEach(r => {
    const score = scoreStore.getScoreById(r.relatedScoreId!)
    if (score) {
      const entry = eventStore.eventEntries.find(ee => ee.id === score.eventEntryId)
      r.athleteName = entry?.athlete.name || ''
      r.team = entry?.athlete.team || ''
    }
  })

  let result = records
  if (correctionFilter.eventId) {
    result = result.filter(r => r.eventId === correctionFilter.eventId)
  }
  if (correctionFilter.team) {
    result = result.filter(r => r.team === correctionFilter.team)
  }
  if (correctionFilter.qualified !== undefined) {
    result = result.filter(r => r.correctionDiff?.afterQualified === correctionFilter.qualified)
  }

  return result
})

const statsSummary = computed(() => {
  let events = eventStore.events.filter(e => e.status !== 'draft')
  if (statsFilter.eventId) {
    events = events.filter(e => e.id === statsFilter.eventId)
  }

  const eventIds = new Set(events.map(e => e.id))
  const entries = eventStore.eventEntries.filter(ee => eventIds.has(ee.eventId))
  const athleteIds = new Set(entries.map(e => e.athleteId))
  const scores = scoreStore.scores.filter(s => eventIds.has(s.eventId))
  const exceptions = exceptionStore.records.filter(r => eventIds.has(r.eventId))

  return {
    eventCount: events.length,
    athleteCount: athleteIds.size,
    validScoreCount: scores.filter(s => s.isQualified).length,
    exceptionCount: exceptions.length
  }
})

const medalTable = computed(() => {
  let teams = [...scoreStore.teamScores]
  if (statsFilter.team) {
    teams = teams.filter(t => t.team === statsFilter.team)
  }
  return teams.slice(0, 10).map(t => ({
    team: t.team,
    gold: t.goldCount,
    silver: t.silverCount,
    bronze: t.bronzeCount,
    totalPoints: t.totalPoints
  }))
})

interface EventStat {
  id: string
  name: string
  athleteCount: number
  validCount: number
  invalidCount: number
  exceptionCount: number
  status: SportsEvent['status']
}

const statsByEvent = computed<EventStat[]>(() => {
  let events = eventStore.events.filter(e => e.status !== 'draft')
  if (statsFilter.eventId) {
    events = events.filter(e => e.id === statsFilter.eventId)
  }
  return events.map(event => {
    const entries = eventStore.getEntriesByEvent(event.id)
    const scores = scoreStore.scores.filter(s => s.eventId === event.id)
    const exceptions = exceptionStore.records.filter(r => r.eventId === event.id)
    const athleteIds = new Set(entries.map(e => e.athleteId))

    return {
      id: event.id,
      name: event.name,
      athleteCount: athleteIds.size,
      validCount: scores.filter(s => s.isQualified).length,
      invalidCount: scores.filter(s => !s.isQualified).length,
      exceptionCount: exceptions.length,
      status: event.status
    }
  })
})

interface TeamStat {
  team: string
  eventCount: number
  athleteCount: number
  totalPoints: number
  gold: number
  silver: number
  bronze: number
}

const statsByTeam = computed<TeamStat[]>(() => {
  const teamMap = new Map<string, { events: Set<string>; athletes: Set<string> }>()

  eventStore.eventEntries.forEach(entry => {
    if (statsFilter.eventId && entry.eventId !== statsFilter.eventId) return
    if (!teamMap.has(entry.athlete.team)) {
      teamMap.set(entry.athlete.team, { events: new Set(), athletes: new Set() })
    }
    const data = teamMap.get(entry.athlete.team)!
    data.events.add(entry.eventId)
    data.athletes.add(entry.athlete.id)
  })

  const teamScores = statsFilter.team
    ? scoreStore.teamScores.filter(t => t.team === statsFilter.team)
    : scoreStore.teamScores

  return teamScores.map(t => {
    const data = teamMap.get(t.team) || { events: new Set(), athletes: new Set() }
    return {
      team: t.team,
      eventCount: data.events.size,
      athleteCount: data.athletes.size,
      totalPoints: t.totalPoints,
      gold: t.goldCount,
      silver: t.silverCount,
      bronze: t.bronzeCount
    }
  })
})

interface ExceptionStat {
  type: ExceptionType
  label: string
  total: number
  pending: number
  approved: number
  rejected: number
  resolved: number
}

const exceptionStats = computed<ExceptionStat[]>(() => {
  const types: ExceptionType[] = ['appeal', 'replay', 'correction']
  return types.map(type => {
    let records = exceptionStore.records.filter(r => r.type === type)
    if (statsFilter.eventId) {
      records = records.filter(r => r.eventId === statsFilter.eventId)
    }
    return {
      type,
      label: exceptionStore.typeLabels[type],
      total: records.length,
      pending: records.filter(r => r.status === 'pending').length,
      approved: records.filter(r => r.status === 'approved').length,
      rejected: records.filter(r => r.status === 'rejected').length,
      resolved: records.filter(r => r.status === 'resolved').length
    }
  })
})

function getExceptionTypeTag(type: ExceptionType) {
  const map: Record<ExceptionType, string> = {
    appeal: 'danger',
    replay: 'warning',
    correction: 'primary'
  }
  return map[type]
}

function handleExport(command: string) {
  if (command === 'event') exportEventRankings()
  else if (command === 'overall') exportOverallRankings()
  else if (command === 'team') exportTeamScores()
  else if (command === 'report') exportReport()
  else if (command === 'correction') exportCorrectionRecords()
}

function buildPrintHeader(title: string) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
<style>
  body { font-family: "Microsoft YaHei", "SimSun", sans-serif; padding: 30px; color: #333; }
  h1 { text-align: center; font-size: 24px; margin-bottom: 4px; font-weight: bold; }
  h2 { font-size: 18px; margin: 24px 0 12px; border-left: 4px solid #409EFF; padding-left: 10px; }
  .print-sub { text-align: center; color: #666; font-size: 13px; margin-bottom: 24px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 14px; }
  th, td { border: 1px solid #666; padding: 8px 12px; text-align: center; }
  th { background: #f0f0f0; font-weight: bold; }
  tr:nth-child(even) { background: #fafafa; }
  .footer { text-align: right; color: #666; font-size: 12px; margin-top: 30px; }
  .stamp-area { margin-top: 40px; display: flex; justify-content: space-between; }
  .stamp-box { width: 180px; text-align: center; }
  .stamp-line { border-bottom: 1px solid #333; padding: 30px 0 5px; }
  .stamp-label { font-size: 13px; color: #333; margin-top: 4px; }
  @media print { body { padding: 20px; } }
</style></head><body>
<h1>${title}</h1>
<div class="print-sub">
  导出时间：${dayjs().format('YYYY年MM月DD日 HH:mm')}
  ${statsFilter.eventId ? ' | 项目：' + getEventName(statsFilter.eventId) : ''}
  ${statsFilter.team ? ' | 学院：' + statsFilter.team : ''}
</div>`
}

function buildPrintFooter() {
  return `<div class="stamp-area">
  <div class="stamp-box"><div class="stamp-line"></div><div class="stamp-label">裁判长签字</div></div>
  <div class="stamp-box"><div class="stamp-line"></div><div class="stamp-label">记录员签字</div></div>
  <div class="stamp-box"><div class="stamp-line"></div><div class="stamp-label">仲裁签字</div></div>
</div>
<div class="footer">智慧体育赛事计分系统</div></body></html>`
}

function openPrintWindow(html: string) {
  const win = window.open('', '_blank')
  if (win) {
    win.document.write(html)
    win.document.close()
    win.onload = () => { win.print() }
  }
}

function getRoundRankings(round: number) {
  if (!filterForm.eventId) return []
  const event = selectedEvent.value
  if (!event) return []

  const scores = scoreStore.getScoresByEventAndRound(filterForm.eventId, round).filter(s => s.isQualified)
  const athleteBests = new Map<string, ScoreRecord>()

  scores.forEach(score => {
    const existing = athleteBests.get(score.athleteId)
    if (!existing) {
      athleteBests.set(score.athleteId, score)
    } else {
      const isBetter = event.type === 'sprint' || event.type === 'relay'
        ? score.result < existing.result
        : score.result > existing.result
      if (isBetter) {
        athleteBests.set(score.athleteId, score)
      }
    }
  })

  const enriched = enrichScoresWithAthlete(Array.from(athleteBests.values()))
  const sorted = [...enriched].sort((a, b) => {
    return isTimedEvent.value ? a.result - b.result : b.result - a.result
  })

  return sorted.map((s, idx) => {
    const entry = eventStore.eventEntries.find(ee => ee.id === s.eventEntryId)
    return {
      ...s,
      rank: idx + 1,
      points: getPointsForRank(idx + 1),
      athleteName: s.athleteName,
      team: s.team,
      resultDisplay: s.resultDisplay,
      eventId: s.eventId,
      athleteId: s.athleteId
    }
  })
}

function exportEventRankings() {
  if (!filterForm.eventId) return
  const event = selectedEvent.value
  if (!event) return

  let html = buildPrintHeader(`${event.name} - 成绩公告`)
  roundList.value.forEach(round => {
    const rankings = filterRankingsByTeam(getRoundRankings(round) as unknown as RankingItem[])
    if (rankings.length === 0) return
    const roundLabel = round === roundList.value.length ? '决赛' : `预赛第${round}轮`
    html += `<h2>${roundLabel}</h2>`
    html += '<table><thead><tr><th>名次</th><th>姓名</th><th>学院</th><th>成绩</th><th>积分</th><th>备注</th></tr></thead><tbody>'

    rankings.forEach(r => {
      const remark = getRemark(r, round)
      html += `<tr><td>${r.rank}</td><td>${r.athleteName}</td><td>${r.team}</td><td>${r.resultDisplay}</td><td>${r.points}</td><td>${remark}</td></tr>`
    })
    html += '</tbody></table>'
  })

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
    if (team.details.length === 0) return
    html += `<h2>${team.team} 得分明细</h2>`
    html += '<table><thead><tr><th>名次</th><th>项目</th><th>运动员</th><th>成绩</th><th>积分</th></tr></thead><tbody>'
    team.details.forEach(d => {
      html += `<tr><td>${d.rank}</td><td>${d.eventName}</td><td>${d.athleteName}</td><td>${d.resultDisplay}</td><td>${d.points}</td></tr>`
    })
    html += '</tbody></table>'
  })

  html += buildPrintFooter()
  openPrintWindow(html)
}

function exportReport() {
  let html = buildPrintHeader('赛事总报表')

  html += '<h2>赛事概览</h2>'
  html += '<table><thead><tr><th>参赛项目</th><th>参赛运动员</th><th>有效成绩</th><th>异常记录</th></tr></thead><tbody>'
  html += `<tr><td>${statsSummary.value.eventCount}</td><td>${statsSummary.value.athleteCount}</td><td>${statsSummary.value.validScoreCount}</td><td>${statsSummary.value.exceptionCount}</td></tr>`
  html += '</tbody></table>'

  html += '<h2>奖牌榜</h2>'
  html += '<table><thead><tr><th>排名</th><th>学院</th><th>金牌</th><th>银牌</th><th>铜牌</th><th>奖牌总数</th><th>总积分</th></tr></thead><tbody>'
  medalTable.value.forEach((t, idx) => {
    html += `<tr><td>${idx + 1}</td><td>${t.team}</td><td>${t.gold}</td><td>${t.silver}</td><td>${t.bronze}</td><td>${t.gold + t.silver + t.bronze}</td><td>${t.totalPoints}</td></tr>`
  })
  html += '</tbody></table>'

  html += '<h2>各项目统计</h2>'
  html += '<table><thead><tr><th>项目</th><th>参赛人数</th><th>有效成绩</th><th>无效成绩</th><th>异常记录</th><th>状态</th></tr></thead><tbody>'
  statsByEvent.value.forEach(e => {
    html += `<tr><td>${e.name}</td><td>${e.athleteCount}</td><td>${e.validCount}</td><td>${e.invalidCount}</td><td>${e.exceptionCount}</td><td>${getEventStatusLabel(e.status)}</td></tr>`
  })
  html += '</tbody></table>'

  html += '<h2>异常处理统计</h2>'
  html += '<table><thead><tr><th>类型</th><th>总数</th><th>待处理</th><th>已批准</th><th>已驳回</th><th>已解决</th></tr></thead><tbody>'
  exceptionStats.value.forEach(e => {
    html += `<tr><td>${e.label}</td><td>${e.total}</td><td>${e.pending}</td><td>${e.approved}</td><td>${e.rejected}</td><td>${e.resolved}</td></tr>`
  })
  html += '</tbody></table>'

  html += buildPrintFooter()
  openPrintWindow(html)
}

function exportCorrectionRecords() {
  const data = correctionRecords.value
  if (data.length === 0) return

  let html = buildPrintHeader('成绩更正记录')
  html += '<table><thead><tr><th>项目</th><th>运动员</th><th>学院</th><th>更正前成绩</th><th>更正后成绩</th><th>是否参与排名</th><th>处理人</th></tr></thead><tbody>'

  data.forEach(r => {
    const before = r.correctionDiff?.beforeDisplay || '-'
    const after = r.correctionDiff?.afterDisplay || '-'
    const qualified = r.correctionDiff?.afterQualified ? '是' : '否'
    html += `<tr><td>${r.eventName}</td><td>${r.athleteName}</td><td>${r.team}</td><td>${before}</td><td>${after}</td><td>${qualified}</td><td>${r.handler || '-'}</td></tr>`
  })

  html += '</tbody></table>'
  html += buildPrintFooter()
  openPrintWindow(html)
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

.stat-card {
  border-radius: 10px;
  padding: 20px;
  color: #fff;
  text-align: center;
}

.stat-blue { background: linear-gradient(135deg, #409EFF, #337ecc); }
.stat-green { background: linear-gradient(135deg, #67c23a, #529b2e); }
.stat-orange { background: linear-gradient(135deg, #e6a23c, #b88230); }
.stat-red { background: linear-gradient(135deg, #f56c6c, #c45656); }

.stat-label {
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  line-height: 1.2;
}

.mb-20 {
  margin-bottom: 20px;
}

.mt-16 {
  margin-top: 16px;
}

.mb-16 {
  margin-bottom: 16px;
}
</style>