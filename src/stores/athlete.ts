import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import type { Athlete, GenderGroup, AgeGroup } from '@/types'
import { saveToStorage, loadFromStorage } from '@/utils/storage'

const generateId = () => Math.random().toString(36).substring(2, 10)

const defaultAthletes: Athlete[] = [
  { id: 'a1', name: '张三', studentId: '2023001', team: '计算机学院', gender: 'male', ageGroup: 'freshman', contact: '13800138001' },
  { id: 'a2', name: '李四', studentId: '2023002', team: '计算机学院', gender: 'male', ageGroup: 'freshman', contact: '13800138002' },
  { id: 'a3', name: '王五', studentId: '2023003', team: '计算机学院', gender: 'male', ageGroup: 'freshman', contact: '13800138003' },
  { id: 'a4', name: '赵六', studentId: '2023004', team: '计算机学院', gender: 'male', ageGroup: 'freshman', contact: '13800138004' },
  { id: 'a5', name: '钱七', studentId: '2022001', team: '电子工程学院', gender: 'male', ageGroup: 'sophomore', contact: '13800138005' },
  { id: 'a6', name: '孙八', studentId: '2022002', team: '电子工程学院', gender: 'male', ageGroup: 'sophomore', contact: '13800138006' },
  { id: 'a7', name: '周九', studentId: '2022003', team: '电子工程学院', gender: 'male', ageGroup: 'sophomore', contact: '13800138007' },
  { id: 'a8', name: '吴十', studentId: '2022004', team: '电子工程学院', gender: 'male', ageGroup: 'sophomore', contact: '13800138008' },
  { id: 'a9', name: '郑晓红', studentId: '2023101', team: '外国语学院', gender: 'female', ageGroup: 'freshman', contact: '13800138009' },
  { id: 'a10', name: '冯美丽', studentId: '2023102', team: '外国语学院', gender: 'female', ageGroup: 'freshman', contact: '13800138010' },
  { id: 'a11', name: '陈丽华', studentId: '2023103', team: '外国语学院', gender: 'female', ageGroup: 'freshman', contact: '13800138011' },
  { id: 'a12', name: '褚文静', studentId: '2022101', team: '经济管理学院', gender: 'female', ageGroup: 'sophomore', contact: '13800138012' },
  { id: 'a13', name: '卫雅婷', studentId: '2022102', team: '经济管理学院', gender: 'female', ageGroup: 'sophomore', contact: '13800138013' },
  { id: 'a14', name: '蒋思琪', studentId: '2022103', team: '经济管理学院', gender: 'female', ageGroup: 'sophomore', contact: '13800138014' },
  { id: 'a15', name: '沈浩然', studentId: '2021001', team: '机械工程学院', gender: 'male', ageGroup: 'junior', contact: '13800138015' },
  { id: 'a16', name: '韩子轩', studentId: '2021002', team: '机械工程学院', gender: 'male', ageGroup: 'junior', contact: '13800138016' },
]

const STORAGE_KEY = 'athletes'
const INIT_FLAG_KEY = 'initialized'

export const useAthleteStore = defineStore('athlete', () => {
  const initialized = loadFromStorage<boolean>(INIT_FLAG_KEY, false)
  const storedAthletes = loadFromStorage<Athlete[]>(STORAGE_KEY, [])

  const initialAthletes = initialized && storedAthletes.length > 0
    ? storedAthletes
    : defaultAthletes

  const athletes = ref<Athlete[]>(initialAthletes)

  if (!initialized) {
    saveToStorage(INIT_FLAG_KEY, true)
    saveToStorage(STORAGE_KEY, athletes.value)
  }

  watch(athletes, (val) => {
    saveToStorage(STORAGE_KEY, val)
  }, { deep: true })

  const allTeams = computed(() => {
    const teams = new Set(athletes.value.map(a => a.team))
    return Array.from(teams).sort()
  })

  function addAthlete(data: Omit<Athlete, 'id'>) {
    const athlete: Athlete = {
      id: generateId(),
      ...data
    }
    athletes.value.push(athlete)
    return athlete
  }

  function updateAthlete(id: string, data: Partial<Athlete>) {
    const index = athletes.value.findIndex(a => a.id === id)
    if (index !== -1) {
      athletes.value[index] = { ...athletes.value[index], ...data }
    }
  }

  function deleteAthlete(id: string) {
    const index = athletes.value.findIndex(a => a.id === id)
    if (index !== -1) {
      athletes.value.splice(index, 1)
    }
  }

  function getAthleteById(id: string) {
    return athletes.value.find(a => a.id === id)
  }

  function filterAthletes(filters: { team?: string; gender?: GenderGroup; ageGroup?: AgeGroup; keyword?: string }) {
    return athletes.value.filter(a => {
      if (filters.team && a.team !== filters.team) return false
      if (filters.gender && a.gender !== filters.gender) return false
      if (filters.ageGroup && a.ageGroup !== filters.ageGroup) return false
      if (filters.keyword) {
        const kw = filters.keyword.toLowerCase()
        return a.name.toLowerCase().includes(kw) || a.studentId.includes(kw)
      }
      return true
    })
  }

  return {
    athletes,
    allTeams,
    addAthlete,
    updateAthlete,
    deleteAthlete,
    getAthleteById,
    filterAthletes
  }
})
