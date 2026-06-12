import { watch, type Ref } from 'vue'
import type { PiniaPluginContext } from 'pinia'

const STORAGE_PREFIX = 'sports_scoring_'

export function saveToStorage<T>(key: string, value: T) {
  try {
    const storageKey = STORAGE_PREFIX + key
    localStorage.setItem(storageKey, JSON.stringify(value))
  } catch (e) {
    console.error('保存数据失败:', e)
  }
}

export function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const storageKey = STORAGE_PREFIX + key
    const data = localStorage.getItem(storageKey)
    if (data === null) return defaultValue
    return JSON.parse(data) as T
  } catch (e) {
    console.error('读取数据失败:', e)
    return defaultValue
  }
}

export function removeFromStorage(key: string) {
  try {
    localStorage.removeItem(STORAGE_PREFIX + key)
  } catch (e) {
    console.error('删除数据失败:', e)
  }
}
