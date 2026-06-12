import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import dayjs from 'dayjs'
import type { SportsEvent, EventType, GenderGroup, AgeGroup, PromotionRule, ScoringMethod, EventEntry } from '@/types'
import { useAthleteStore } from './athlete'
import { saveToStorage, loadFromStorage } from '@/utils/storage'

const generateId = () => Math.random().toString(36).substring(2, 10)

const defaultScoringRules = [7, 5, 4, 3, 2, 1]

const defaultEvents: SportsEvent[] = [
  {
    id: 'e1',
    name: '男子100米',
    type: 'sprint',
    genderGroup: 'male',
    ageGroup: 'freshman',
    lanes: 8,
    rounds: 2,
    promotionRule: { type: 'topN', value: 4, description: '每组前4名晋级' },
    scoringMethod: 'time',
    scoringRules: defaultScoringRules,
    status: 'ongoing',
    locked: false,
    createdAt: dayjs().subtract(1, 'day').toISOString(),
    description: '新生组男子100米短跑'
  },
  {
    id: 'e2',
    name: '女子跳远',
    type: 'longJump',
    genderGroup: 'female',
    ageGroup: 'freshman',
    lanes: 1,
    rounds: 1,
    promotionRule: { type: 'all', value: 0, description: '一次性决赛' },
    scoringMethod: 'distance',
    scoringRules: defaultScoringRules,
    status: 'pending',
    locked: false,
    createdAt: dayjs().subtract(1, 'day').toISOString(),
    description: '新生组女子跳远'
  },
  {
    id: 'e3',
    name: '男子铅球',
    type: 'throw',
    genderGroup: 'male',
    ageGroup: 'sophomore',
    lanes: 1,
    rounds: 1,
    promotionRule: { type: 'all', value: 0, description: '一次性决赛' },
    scoringMethod: 'distance',
    scoringRules: defaultScoringRules,
    status: 'pending',
    locked: false,
    createdAt: dayjs().subtract(12, 'hour').toISOString(),
    description: '大二男子铅球'
  },
  {
    id: 'e4',
    name: '男子4x100米接力',
    type: 'relay',
    genderGroup: 'male',
    ageGroup: 'freshman',
    lanes: 8,
    rounds: 2,
    promotionRule: { type: 'topN', value: 4, description: '每组前4名晋级决赛' },
    scoringMethod: 'time',
    scoringRules: defaultScoringRules,
    status: 'pending',
    locked: false,
    createdAt: dayjs().subtract(2, 'hour').toISOString(),
    description: '新生组男子4x100米接力'
  }
]

const EVENTS_KEY = 'events'
const EVENT_ENTRIES_KEY = 'event_entries'
const EVENTS_INIT_FLAG = 'events_initialized'

export const useEventStore = defineStore('event', () => {
  const initFlag = loadFromStorage<boolean>(EVENTS_INIT_FLAG, false)
  const storedEvents = loadFromStorage<SportsEvent[]>(EVENTS_KEY, [])
  const storedEntries = loadFromStorage<EventEntry[]>(EVENT_ENTRIES_KEY, [])

  const initialEvents = initFlag && storedEvents.length > 0
    ? storedEvents
    : defaultEvents

  const initialEntries = initFlag
    ? storedEntries
    : []

  const events = ref<SportsEvent[]>(initialEvents)
  const eventEntries = ref<EventEntry[]>(initialEntries)

  if (!initFlag) {
    saveToStorage(EVENTS_INIT_FLAG, true)
    saveToStorage(EVENTS_KEY, events.value)
    saveToStorage(EVENT_ENTRIES_KEY, eventEntries.value)
  }

  watch(events, (val) => saveToStorage(EVENTS_KEY, val), { deep: true })
  watch(eventEntries, (val) => saveToStorage(EVENT_ENTRIES_KEY, val), { deep: true })

  const eventTypeLabels: Record<EventType, string> = {
    sprint: '短跑',
    longJump: '跳远',
    throw: '投掷',
    relay: '接力'
  }

  const genderGroupLabels: Record<GenderGroup, string> = {
    male: '男子组',
    female: '女子组',
    mixed: '混合组'
  }

  const ageGroupLabels: Record<AgeGroup, string> = {
    freshman: '大一',
    sophomore: '大二',
    junior: '大三',
    senior: '大四',
    teacher: '教工组'
  }

  const scoringMethodLabels: Record<ScoringMethod, string> = {
    time: '计时制',
    distance: '距离制',
    points: '积分制'
  }

  const statusLabels = {
    draft: '草稿',
    pending: '待开始',
    ongoing: '进行中',
    finished: '已结束'
  }

  const activeEvents = computed(() => events.value.filter(e => e.status !== 'draft'))

  function createEvent(data: Omit<SportsEvent, 'id' | 'createdAt' | 'status' | 'locked'>) {
    const event: SportsEvent = {
      id: generateId(),
      ...data,
      status: 'pending',
      locked: false,
      createdAt: dayjs().toISOString()
    }
    events.value.push(event)
    return event
  }

  function updateEvent(id: string, data: Partial<SportsEvent>) {
    const index = events.value.findIndex(e => e.id === id)
    if (index !== -1) {
      events.value[index] = { ...events.value[index], ...data }
    }
  }

  function deleteEvent(id: string) {
    const index = events.value.findIndex(e => e.id === id)
    if (index !== -1) {
      events.value.splice(index, 1)
      eventEntries.value = eventEntries.value.filter(ee => ee.eventId !== id)
    }
  }

  function getEventById(id: string) {
    return events.value.find(e => e.id === id)
  }

  function updateEventStatus(id: string, status: SportsEvent['status']) {
    const index = events.value.findIndex(e => e.id === id)
    if (index !== -1) {
      const updated = { ...events.value[index], status }
      events.value.splice(index, 1, updated)
    }
  }

  function lockEvent(id: string, operator: string) {
    const index = events.value.findIndex(e => e.id === id)
    if (index !== -1) {
      const updated = {
        ...events.value[index],
        locked: true,
        lockedAt: dayjs().toISOString(),
        lockedBy: operator
      }
      events.value.splice(index, 1, updated)
    }
  }

  function unlockEvent(id: string) {
    const index = events.value.findIndex(e => e.id === id)
    if (index !== -1) {
      const updated = {
        ...events.value[index],
        locked: false,
        lockedAt: undefined,
        lockedBy: undefined
      }
      events.value.splice(index, 1, updated)
    }
  }

  function getEntriesByEvent(eventId: string) {
    return eventEntries.value.filter(ee => ee.eventId === eventId)
  }

  function getEntriesByEventAndRound(eventId: string, roundNumber: number) {
    return eventEntries.value.filter(ee => ee.eventId === eventId && ee.roundNumber === roundNumber)
  }

  function addAthletesToEvent(eventId: string, athleteIds: string[], roundNumber: number = 1) {
    const athleteStore = useAthleteStore()
    const event = getEventById(eventId)
    if (!event) return

    const existingEntryIds = new Set(
      eventEntries.value
        .filter(ee => ee.eventId === eventId && ee.roundNumber === roundNumber)
        .map(ee => ee.athleteId)
    )

    const newEntries: EventEntry[] = []
    let groupCounter = 1
    let laneCounter = 1

    athleteIds.forEach((athleteId, idx) => {
      if (existingEntryIds.has(athleteId)) return

      const athlete = athleteStore.getAthleteById(athleteId)
      if (!athlete) return

      if (event.type === 'sprint' || event.type === 'relay') {
        if (laneCounter > event.lanes) {
          laneCounter = 1
          groupCounter++
        }
      }

      newEntries.push({
        id: generateId(),
        eventId,
        athleteId,
        athlete,
        laneNumber: (event.type === 'sprint' || event.type === 'relay') ? laneCounter : undefined,
        roundNumber,
        groupNumber: groupCounter,
        checkInStatus: 'pending'
      })

      if (event.type === 'sprint' || event.type === 'relay') {
        laneCounter++
      } else {
        groupCounter = 1
      }
    })

    eventEntries.value.push(...newEntries)
    return newEntries
  }

  function promoteAthletesToNextRound(eventId: string, currentRound: number) {
    const event = getEventById(eventId)
    if (!event || currentRound >= event.rounds) return []

    const currentEntries = getEntriesByEventAndRound(eventId, currentRound)
    const { promotionRule } = event

    const groups = new Map<number, EventEntry[]>()
    currentEntries.forEach(entry => {
      const group = entry.groupNumber
      if (!groups.has(group)) groups.set(group, [])
      groups.get(group)!.push(entry)
    })

    const promotedIds: string[] = []
    groups.forEach(entries => {
      let toPromote: EventEntry[] = []
      if (promotionRule.type === 'topN') {
        toPromote = entries.slice(0, promotionRule.value)
      } else if (promotionRule.type === 'percentage') {
        const n = Math.ceil(entries.length * promotionRule.value / 100)
        toPromote = entries.slice(0, n)
      } else {
        toPromote = entries
      }
      promotedIds.push(...toPromote.map(e => e.athleteId))
    })

    return addAthletesToEvent(eventId, promotedIds, currentRound + 1)
  }

  function updateCheckInStatus(entryId: string, status: EventEntry['checkInStatus']) {
    const entry = eventEntries.value.find(ee => ee.id === entryId)
    if (entry) {
      entry.checkInStatus = status
      if (status !== 'pending') {
        entry.checkedInAt = dayjs().toISOString()
      }
    }
  }

  function filterEvents(filters: { type?: EventType; status?: SportsEvent['status']; genderGroup?: GenderGroup; keyword?: string }) {
    return events.value.filter(e => {
      if (filters.type && e.type !== filters.type) return false
      if (filters.status && e.status !== filters.status) return false
      if (filters.genderGroup && e.genderGroup !== filters.genderGroup) return false
      if (filters.keyword && !e.name.includes(filters.keyword)) return false
      return true
    })
  }

  return {
    events,
    eventEntries,
    eventTypeLabels,
    genderGroupLabels,
    ageGroupLabels,
    scoringMethodLabels,
    statusLabels,
    activeEvents,
    createEvent,
    updateEvent,
    deleteEvent,
    getEventById,
    updateEventStatus,
    lockEvent,
    unlockEvent,
    getEntriesByEvent,
    getEntriesByEventAndRound,
    addAthletesToEvent,
    promoteAthletesToNextRound,
    updateCheckInStatus,
    filterEvents
  }
})
