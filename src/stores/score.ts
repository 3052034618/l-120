import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import dayjs from 'dayjs'
import type { ScoreRecord, RankingItem, TeamScore } from '@/types'
import { useEventStore } from './event'
import { saveToStorage, loadFromStorage } from '@/utils/storage'

const generateId = () => Math.random().toString(36).substring(2, 10)

const SCORES_KEY = 'scores'
const SCORES_INIT_FLAG = 'scores_initialized'

export interface ScoreCorrectionDiff {
  beforeResult: number
  afterResult: number
  beforeDisplay: string
  afterDisplay: string
  beforeQualified: boolean
  afterQualified: boolean
}

export const useScoreStore = defineStore('score', () => {
  const eventStore = useEventStore()

  const initFlag = loadFromStorage<boolean>(SCORES_INIT_FLAG, false)
  const storedScores = loadFromStorage<ScoreRecord[]>(SCORES_KEY, [])

  const scores = ref<ScoreRecord[]>(initFlag ? storedScores : [])

  if (!initFlag) {
    saveToStorage(SCORES_INIT_FLAG, true)
    saveToStorage(SCORES_KEY, scores.value)
  }

  watch(scores, (val) => saveToStorage(SCORES_KEY, val), { deep: true })

  function formatResult(result: number, scoringMethod: 'time' | 'distance'): string {
    if (scoringMethod === 'time') {
      const totalSeconds = result
      const minutes = Math.floor(totalSeconds / 60)
      const seconds = (totalSeconds % 60).toFixed(2)
      if (minutes > 0) {
        return `${minutes}'${parseFloat(seconds).toString().padStart(5, '0')}"`
      }
      return `${seconds}"`
    } else {
      return `${result.toFixed(2)}m`
    }
  }

  function parseTimeString(str: string): number | null {
    if (!str || typeof str !== 'string') return null
    let cleaned = str.trim()
    cleaned = cleaned.replace(/\s+/g, '')
    cleaned = cleaned.replace(/m$/, '')
    cleaned = cleaned.replace(/"$/, '')

    if (cleaned.includes("'")) {
      const parts = cleaned.split("'")
      const minutes = parseFloat(parts[0])
      const secondsStr = parts[1] || '0'
      const seconds = parseFloat(secondsStr)
      const total = (isNaN(minutes) ? 0 : minutes) * 60 + (isNaN(seconds) ? 0 : seconds)
      return total > 0 ? total : null
    }

    const val = parseFloat(cleaned)
    return isNaN(val) || val <= 0 ? null : val
  }

  function findExistingScore(eventEntryId: string, roundNumber: number): ScoreRecord | undefined {
    return scores.value.find(
      s => s.eventEntryId === eventEntryId && s.roundNumber === roundNumber
    )
  }

  function addScore(data: Omit<ScoreRecord, 'id' | 'recordedAt' | 'resultDisplay'> & { scoringMethod: 'time' | 'distance' }) {
    const existing = findExistingScore(data.eventEntryId, data.roundNumber)
    if (existing) {
      const updated: ScoreRecord = {
        ...existing,
        ...data,
        resultDisplay: formatResult(data.result, data.scoringMethod),
        recordedAt: dayjs().toISOString()
      }
      delete (updated as any).scoringMethod
      const idx = scores.value.findIndex(s => s.id === existing.id)
      if (idx !== -1) {
        scores.value[idx] = updated
      }
      return { record: updated, isNew: false, diff: getDiff(existing, updated, data.scoringMethod) }
    }

    const record: ScoreRecord = {
      id: generateId(),
      ...data,
      resultDisplay: formatResult(data.result, data.scoringMethod),
      recordedAt: dayjs().toISOString()
    }
    delete (record as any).scoringMethod
    scores.value.push(record)
    return { record, isNew: true, diff: null }
  }

  function getDiff(before: ScoreRecord, after: ScoreRecord, scoringMethod: 'time' | 'distance'): ScoreCorrectionDiff {
    return {
      beforeResult: before.result,
      afterResult: after.result,
      beforeDisplay: before.resultDisplay,
      afterDisplay: after.resultDisplay,
      beforeQualified: before.isQualified,
      afterQualified: after.isQualified
    }
  }

  function updateScore(id: string, data: Partial<ScoreRecord> & { scoringMethod?: 'time' | 'distance' }) {
    const index = scores.value.findIndex(s => s.id === id)
    if (index !== -1) {
      const updated = { ...scores.value[index], ...data }
      if (data.result !== undefined && data.scoringMethod) {
        updated.resultDisplay = formatResult(data.result, data.scoringMethod)
      }
      delete (updated as any).scoringMethod
      scores.value[index] = updated
      return { before: scores.value[index], after: updated }
    }
    return null
  }

  function deleteScore(id: string) {
    const index = scores.value.findIndex(s => s.id === id)
    if (index !== -1) {
      scores.value.splice(index, 1)
    }
  }

  function getScoresByEvent(eventId: string) {
    return scores.value.filter(s => s.eventId === eventId)
  }

  function getScoresByEventEntry(eventEntryId: string) {
    return scores.value.filter(s => s.eventEntryId === eventEntryId)
  }

  function getScoresByEventAndRound(eventId: string, roundNumber: number) {
    return scores.value.filter(s => s.eventId === eventId && s.roundNumber === roundNumber)
  }

  function getScoreById(id: string) {
    return scores.value.find(s => s.id === id)
  }

  function calculateGroupRankings(eventId: string, roundNumber: number, groupNumber: number) {
    const event = eventStore.getEventById(eventId)
    if (!event) return []

    const groupScores = scores.value.filter(
      s => s.eventId === eventId
        && s.roundNumber === roundNumber
        && s.groupNumber === groupNumber
        && s.isQualified
    )

    const athleteBests = new Map<string, ScoreRecord>()
    groupScores.forEach(score => {
      const existing = athleteBests.get(score.athleteId)
      if (!existing) {
        athleteBests.set(score.athleteId, score)
      } else {
        const isBetter = event.scoringMethod === 'time'
          ? score.result < existing.result
          : score.result > existing.result
        if (isBetter) {
          athleteBests.set(score.athleteId, score)
        }
      }
    })

    const ranked = Array.from(athleteBests.values()).sort((a, b) => {
      return event.scoringMethod === 'time' ? a.result - b.result : b.result - a.result
    })

    ranked.forEach((score, idx) => {
      score.rankInGroup = idx + 1
    })

    return ranked
  }

  const overallRankings = computed<RankingItem[]>(() => {
    const result: RankingItem[] = []
    const athleteEventBests = new Map<string, ScoreRecord>()

    scores.value.forEach(score => {
      if (!score.isQualified) return
      const key = `${score.eventId}_${score.athleteId}`
      const existing = athleteEventBests.get(key)
      const event = eventStore.getEventById(score.eventId)
      if (!event) return

      if (!existing) {
        athleteEventBests.set(key, score)
      } else {
        const isBetter = event.scoringMethod === 'time'
          ? score.result < existing.result
          : score.result > existing.result
        if (isBetter) {
          athleteEventBests.set(key, score)
        }
      }
    })

    const groupedByEvent = new Map<string, ScoreRecord[]>()
    athleteEventBests.forEach((score) => {
      if (!groupedByEvent.has(score.eventId)) {
        groupedByEvent.set(score.eventId, [])
      }
      groupedByEvent.get(score.eventId)!.push(score)
    })

    groupedByEvent.forEach((eventScores, eventId) => {
      const event = eventStore.getEventById(eventId)
      if (!event) return

      eventScores.sort((a, b) => {
        return event.scoringMethod === 'time' ? a.result - b.result : b.result - a.result
      })

      eventScores.forEach((score, idx) => {
        const rank = idx + 1
        score.overallRank = rank
        const points = rank <= event.scoringRules.length ? event.scoringRules[rank - 1] : 0
        score.scoredPoints = points

        const eventEntry = eventStore.eventEntries.find(ee => ee.id === score.eventEntryId)
        result.push({
          rank,
          athleteId: score.athleteId,
          athleteName: eventEntry?.athlete.name || '',
          team: eventEntry?.athlete.team || '',
          eventId,
          eventName: event.name,
          bestResult: score.result,
          resultDisplay: score.resultDisplay,
          points
        })
      })
    })

    return result
  })

  const teamScores = computed<TeamScore[]>(() => {
    const teamMap = new Map<string, TeamScore>()

    overallRankings.value.forEach(item => {
      if (!teamMap.has(item.team)) {
        teamMap.set(item.team, {
          team: item.team,
          totalPoints: 0,
          goldCount: 0,
          silverCount: 0,
          bronzeCount: 0,
          details: []
        })
      }
      const team = teamMap.get(item.team)!
      team.totalPoints += item.points
      team.details.push(item)
      if (item.rank === 1) team.goldCount++
      else if (item.rank === 2) team.silverCount++
      else if (item.rank === 3) team.bronzeCount++
    })

    return Array.from(teamMap.values()).sort((a, b) => b.totalPoints - a.totalPoints)
  })

  function getEventRankings(eventId: string): RankingItem[] {
    return overallRankings.value.filter(r => r.eventId === eventId)
  }

  return {
    scores,
    overallRankings,
    teamScores,
    formatResult,
    parseTimeString,
    addScore,
    updateScore,
    deleteScore,
    getScoresByEvent,
    getScoresByEventEntry,
    getScoresByEventAndRound,
    getScoreById,
    calculateGroupRankings,
    getEventRankings
  }
})
