<template>
  <el-container class="app-container">
    <el-aside width="220px" class="app-aside">
      <div class="app-logo">
        <el-icon :size="32" color="#409eff"><Trophy /></el-icon>
        <div class="logo-text">
          <div class="logo-title">智慧体育</div>
          <div class="logo-subtitle">赛事计分系统</div>
        </div>
      </div>

      <el-menu
        :default-active="activeMenu"
        router
        background-color="#001529"
        text-color="#a6adb4"
        active-text-color="#ffffff"
        class="app-menu"
      >
        <el-menu-item index="/events">
          <el-icon><Trophy /></el-icon>
          <span>项目管理</span>
        </el-menu-item>
        <el-menu-item index="/check-in">
          <el-icon><Tickets /></el-icon>
          <span>检录管理</span>
        </el-menu-item>
        <el-menu-item index="/scores">
          <el-icon><EditPen /></el-icon>
          <span>成绩录入</span>
        </el-menu-item>
        <el-menu-item index="/ranking">
          <el-icon><Rank /></el-icon>
          <span>排名发布</span>
          <el-badge
            v-if="unresolvedCount > 0"
            :value="unresolvedCount"
            type="warning"
            class="menu-badge"
          />
        </el-menu-item>
        <el-menu-item index="/exceptions">
          <el-icon><Warning /></el-icon>
          <span>异常处理</span>
          <el-badge
            v-if="pendingExceptionCount > 0"
            :value="pendingExceptionCount"
            type="danger"
            class="menu-badge"
          />
        </el-menu-item>
      </el-menu>

      <div class="app-footer">
        <div class="footer-info">
          <el-icon><Monitor /></el-icon>
          <span>裁判工作台</span>
        </div>
        <div class="footer-time">{{ currentTime }}</div>
      </div>
    </el-aside>

    <el-container class="app-main-container">
      <el-header class="app-header">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item>{{ currentPageTitle }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-tooltip content="刷新数据">
            <el-button circle :icon="RefreshRight" @click="handleRefresh" />
          </el-tooltip>
          <el-dropdown>
            <span class="user-info">
              <el-avatar :size="32" style="background-color: #409eff">
                <el-icon><User /></el-icon>
              </el-avatar>
              <span class="user-name">裁判组</span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item>
                  <el-icon><Setting /></el-icon>
                  系统设置
                </el-dropdown-item>
                <el-dropdown-item divided>
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="app-main">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import {
  Trophy, Tickets, EditPen, Rank, Warning, Monitor, RefreshRight, User, Setting, SwitchButton
} from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import { useExceptionStore } from '@/stores/exception'
import { useScoreStore } from '@/stores/score'

const route = useRoute()
const exceptionStore = useExceptionStore()
const scoreStore = useScoreStore()

const activeMenu = computed(() => route.path)
const currentPageTitle = computed(() => (route.meta.title as string) || '')

const currentTime = ref('')
let timer: number | null = null

function updateTime() {
  currentTime.value = dayjs().format('YYYY-MM-DD HH:mm:ss')
}

onMounted(() => {
  updateTime()
  timer = window.setInterval(updateTime, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

const pendingExceptionCount = computed(() => exceptionStore.pendingRecords.length)
const unresolvedCount = computed(() => 0)

function handleRefresh() {
  // 触发页面重新渲染
  window.location.reload()
}
</script>

<style scoped>
.app-container {
  height: 100vh;
  width: 100vw;
  overflow: hidden;
}

.app-aside {
  background: #001529;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.app-logo {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.logo-text {
  display: flex;
  flex-direction: column;
}

.logo-title {
  font-size: 18px;
  font-weight: 700;
  color: #fff;
  line-height: 1.2;
}

.logo-subtitle {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
  margin-top: 2px;
  letter-spacing: 1px;
}

.app-menu {
  flex: 1;
  border-right: none;
  padding: 8px 0;
}

.app-menu :deep(.el-menu-item) {
  height: 50px;
  line-height: 50px;
  margin: 4px 8px;
  border-radius: 6px;
}

.app-menu :deep(.el-menu-item:hover) {
  background-color: rgba(255, 255, 255, 0.08) !important;
}

.app-menu :deep(.el-menu-item.is-active) {
  background-color: #409eff !important;
}

.menu-badge {
  margin-left: 8px;
}

.app-footer {
  padding: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.footer-info {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 13px;
  margin-bottom: 6px;
}

.footer-time {
  color: rgba(255, 255, 255, 0.45);
  font-size: 12px;
  font-family: 'Courier New', monospace;
}

.app-main-container {
  background: #f5f7fa;
  overflow: hidden;
}

.app-header {
  background: #fff;
  border-bottom: 1px solid #ebeef5;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 24px;
  height: 56px;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
}

.header-left {
  display: flex;
  align-items: center;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition: background 0.2s;
}

.user-info:hover {
  background: #f5f7fa;
}

.user-name {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}

.app-main {
  padding: 0;
  overflow: hidden;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
