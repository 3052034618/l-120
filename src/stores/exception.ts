import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import dayjs from 'dayjs'
import type { ExceptionRecord, ExceptionType, ExceptionStatus } from '@/types'

const generateId = () => Math.random().toString(36).substring(2, 10)

export const useExceptionStore = defineStore('exception', () => {
  const records = ref<ExceptionRecord[]>([])

  const typeLabels: Record<ExceptionType, string> = {
    appeal: '申诉',
    replay: '重赛',
    correction: '成绩更正'
  }

  const statusLabels: Record<ExceptionStatus, string> = {
    pending: '待处理',
    approved: '已批准',
    rejected: '已驳回',
    resolved: '已解决'
  }

  const statusTypeMap: Record<ExceptionStatus, 'info' | 'success' | 'warning' | 'danger'> = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger',
    resolved: 'info'
  }

  const pendingRecords = computed(() => records.value.filter(r => r.status === 'pending'))

  function addRecord(data: Omit<ExceptionRecord, 'id' | 'createdAt' | 'status'>) {
    const record: ExceptionRecord = {
      id: generateId(),
      ...data,
      status: 'pending',
      createdAt: dayjs().toISOString()
    }
    records.value.push(record)
    return record
  }

  function updateRecord(id: string, data: Partial<ExceptionRecord>) {
    const index = records.value.findIndex(r => r.id === id)
    if (index !== -1) {
      records.value[index] = { ...records.value[index], ...data }
    }
  }

  function handleRecord(id: string, status: ExceptionStatus, resolution: string, handler: string) {
    const record = records.value.find(r => r.id === id)
    if (record) {
      record.status = status
      record.resolution = resolution
      record.handler = handler
      record.handledAt = dayjs().toISOString()
    }
  }

  function deleteRecord(id: string) {
    const index = records.value.findIndex(r => r.id === id)
    if (index !== -1) {
      records.value.splice(index, 1)
    }
  }

  function getRecordsByEvent(eventId: string) {
    return records.value.filter(r => r.eventId === eventId)
  }

  function filterRecords(filters: { type?: ExceptionType; status?: ExceptionStatus; eventId?: string }) {
    return records.value.filter(r => {
      if (filters.type && r.type !== filters.type) return false
      if (filters.status && r.status !== filters.status) return false
      if (filters.eventId && r.eventId !== filters.eventId) return false
      return true
    })
  }

  return {
    records,
    typeLabels,
    statusLabels,
    statusTypeMap,
    pendingRecords,
    addRecord,
    updateRecord,
    handleRecord,
    deleteRecord,
    getRecordsByEvent,
    filterRecords
  }
})
