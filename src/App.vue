<template>
  <div class="app-wrapper" :class="{ 'sidebar-collapsed': sidebarCollapsed, 'dark-theme': isDark }">
    <!-- 侧边栏 -->
    <nav class="sidebar" :style="{ width: sidebarCollapsed ? '56px' : '200px', minWidth: sidebarCollapsed ? '56px' : '200px' }">
      <div class="sidebar-header">
        <span class="sidebar-logo" v-show="!sidebarCollapsed">
          <span>📝</span> 便签
        </span>
        <span class="sidebar-logo-collapsed" v-show="sidebarCollapsed">🍃</span>
        <button class="sidebar-toggle" @click="sidebarCollapsed = !sidebarCollapsed" :title="sidebarCollapsed ? '展开侧栏' : '收起侧栏'">
          {{ sidebarCollapsed ? '»' : '«' }}
        </button>
      </div>

      <router-link to="/today" class="nav-item" :class="{ active: $route.name === 'today' }">
        <span class="icon">📋</span> <span class="nav-text" v-show="!sidebarCollapsed">今日</span>
      </router-link>
      <router-link to="/quadrant" class="nav-item" :class="{ active: $route.name === 'quadrant' }">
        <span class="icon">🎯</span> <span class="nav-text" v-show="!sidebarCollapsed">四象限</span>
      </router-link>
      <router-link to="/tasks" class="nav-item" :class="{ active: $route.name === 'tasks' }">
        <span class="icon">📝</span> <span class="nav-text" v-show="!sidebarCollapsed">任务列表</span>
      </router-link>
      <router-link to="/pomodoro" class="nav-item" :class="{ active: $route.name === 'pomodoro' }">
        <span class="icon">🍅</span> <span class="nav-text" v-show="!sidebarCollapsed">番茄时钟</span>
      </router-link>
      <router-link to="/calendar" class="nav-item" :class="{ active: $route.name === 'calendar' }">
        <span class="icon">📅</span> <span class="nav-text" v-show="!sidebarCollapsed">日历</span>
      </router-link>

      <div class="sidebar-bottom">
        <router-link to="/settings" class="nav-item" :class="{ active: $route.name === 'settings' }">
          <span class="icon">⚙️</span> <span class="nav-text" v-show="!sidebarCollapsed">设置</span>
        </router-link>
      </div>
    </nav>

    <!-- 主内容 -->
    <main class="main-content">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()
const sidebarCollapsed = ref(false)

// 暗色主题
const isDark = ref(false)

function applyTheme(dark) {
  if (dark) {
    document.documentElement.setAttribute('data-theme', 'dark')
  } else {
    document.documentElement.removeAttribute('data-theme')
  }
  isDark.value = dark
}

onMounted(() => {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission()
  }

  // 加载主题设置
  const themeSetting = localStorage.getItem('dailyclean_theme')
  if (themeSetting === 'dark') {
    applyTheme(true)
  } else if (themeSetting === 'light') {
    applyTheme(false)
  } else {
    // 跟随系统
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    applyTheme(prefersDark)
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!localStorage.getItem('dailyclean_theme')) {
        applyTheme(e.matches)
      }
    })
  }

  // 加载侧栏状态
  const collapsed = localStorage.getItem('dailyclean_sidebar_collapsed')
  if (collapsed === 'true') sidebarCollapsed.value = true
})

watch(sidebarCollapsed, (val) => {
  localStorage.setItem('dailyclean_sidebar_collapsed', val ? 'true' : 'false')
})

// 暴露主题方法供 Settings.vue 调用
window.__dailyclean_setTheme = function(theme) {
  if (theme === 'dark') applyTheme(true)
  else if (theme === 'light') applyTheme(false)
  else {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    applyTheme(prefersDark)
    localStorage.removeItem('dailyclean_theme')
  }
  localStorage.setItem('dailyclean_theme', theme)
}

window.__dailyclean_isDark = function() { return isDark.value }
</script>
