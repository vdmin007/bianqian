<template>
  <div>
    <div class="page-header">
      <div class="page-title">⚙️ 设置</div>
    </div>
    <div class="page-body">
      <!-- 通知设置 -->
      <div class="settings-group">
        <div class="settings-group-title">🔔 通知</div>
        <div class="card">
          <div class="settings-row">
            <div class="settings-label">待办到期提醒</div>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input type="checkbox" v-model="notifEnabled" @change="saveSettings" />
            </label>
          </div>
          <div class="settings-row">
            <div class="settings-label">提醒时间</div>
            <select v-model="notifBefore" class="select" @change="saveSettings">
              <option value="0">正点提醒</option>
              <option value="5">提前5分钟</option>
              <option value="15">提前15分钟</option>
              <option value="30">提前30分钟</option>
              <option value="60">提前1小时</option>
            </select>
          </div>
          <div class="settings-row">
            <div class="settings-label">番茄钟提醒</div>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input type="checkbox" v-model="pomodoroNotif" @change="saveSettings" />
            </label>
          </div>
          <div class="settings-row">
            <button class="btn btn-ghost" style="font-size:13px;" @click="requestNotifPermission">
              {{ notifPermission === 'granted' ? '✅ 通知权限已开启' : '📨 请求通知权限' }}
            </button>
          </div>
        </div>
      </div>

      <!-- 日历同步 -->
      <div class="settings-group">
        <div class="settings-group-title">📅 日历同步</div>
        <div class="card">
          <div class="settings-row">
            <div class="settings-label">同步苹果日历</div>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input type="checkbox" v-model="calSync" @change="saveSettings" />
            </label>
          </div>
          <div v-if="calSync" style="margin-top:12px;padding:12px;background:rgba(0,122,255,0.06);border-radius:8px;font-size:13px;color:var(--text-secondary);">
            已开启日历同步。系统日历事件将在日历视图中显示。
          </div>
        </div>
      </div>

      <!-- 备忘录导入 -->
      <div class="settings-group">
        <div class="settings-group-title">📋 苹果备忘录导入</div>
        <div class="card">
          <div style="font-size:14px;color:var(--text-secondary);margin-bottom:16px;">
            从苹果备忘录导入内容作为待办任务
          </div>
          <button class="btn btn-primary" @click="showImportModal = true">📥 打开备忘录导入</button>
        </div>
      </div>

      <!-- 外观设置 -->
      <div class="settings-group">
        <div class="settings-group-title">🎨 外观</div>
        <div class="card">
          <div class="settings-row">
            <div class="settings-label">深色模式</div>
            <select v-model="themeMode" class="select" @change="changeTheme">
              <option value="system">跟随系统</option>
              <option value="light">浅色</option>
              <option value="dark">深色</option>
            </select>
          </div>
        </div>
      </div>

      <!-- 通用设置 -->
      <div class="settings-group">
        <div class="settings-group-title">⚙️ 通用</div>
        <div class="card">
          <div class="settings-row">
            <div class="settings-label">开机自启</div>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input type="checkbox" v-model="autoLaunch" @change="saveSettings" />
            </label>
          </div>
          <div class="settings-row">
            <div class="settings-label">菜单栏常驻</div>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input type="checkbox" v-model="menuBar" @change="saveSettings" />
            </label>
          </div>
          <div class="settings-row">
            <div class="settings-label">跟随系统外观</div>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input type="checkbox" v-model="followSystem" @change="saveSettings" />
            </label>
          </div>
        </div>
      </div>

      <!-- 数据管理 -->
      <div class="settings-group">
        <div class="settings-group-title">💾 数据管理</div>
        <div class="card">
          <div class="settings-row">
            <div class="settings-label">数据存储</div>
            <span style="font-size:12px;color:var(--text-secondary);">本地浏览器存储</span>
          </div>
          <div style="display:flex;gap:10px;margin-top:16px;">
            <button class="btn btn-ghost" @click="exportData">📤 导出数据</button>
            <button class="btn btn-danger" @click="clearData" style="background:rgba(255,59,48,0.1);color:#FF3B30;border:1px solid #FF3B30;">🗑️ 清除数据</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 备忘录导入模态框 -->
    <div v-if="showImportModal" class="modal-overlay" @click.self="showImportModal = false">
      <div class="modal" style="width:520px;">
        <div class="modal-title">📋 苹果备忘录导入</div>

        <div style="font-size:13px;color:var(--text-secondary);margin-bottom:16px;">
          ⚠️ 请确保 macOS 系统已开启「允许访问」：系统设置 → 隐私与安全性 → 自动化 → 便签
        </div>

        <div style="font-size:14px;font-weight:600;margin-bottom:10px;">选择导入方式</div>
        <div style="display:flex;gap:10px;margin-bottom:16px;">
          <div
            class="delete-option"
            :class="{ selected: importMode === 'one' }"
            style="flex:1;"
            @click="importMode = 'one'"
          >
            <input type="radio" :checked="importMode === 'one'" />
            <div>
              <div style="font-weight:600;">逐条导入</div>
              <div style="font-size:12px;color:var(--text-secondary);">每个备忘录为一条任务</div>
            </div>
          </div>
          <div
            class="delete-option"
            :class="{ selected: importMode === 'all' }"
            style="flex:1;"
            @click="importMode = 'all'"
          >
            <input type="radio" :checked="importMode === 'all'" />
            <div>
              <div style="font-weight:600;">一键全部导入</div>
              <div style="font-size:12px;color:var(--text-secondary);">导入所有备忘录内容</div>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">导入后归属分类</label>
          <select v-model="importCategory" class="select" style="width:100%;">
            <option value="">无分类</option>
            <option v-for="c in store.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>

        <div class="modal-actions">
          <button class="btn btn-ghost" @click="showImportModal = false">取消</button>
          <button class="btn btn-primary" @click="doImport" :disabled="importing">
            {{ importing ? '导入中...' : '📥 开始导入' }}
          </button>
        </div>

        <div v-if="importResult" style="margin-top:16px;padding:12px;border-radius:8px;background:rgba(52,199,89,0.1);font-size:13px;">
          ✅ 导入成功！共导入 {{ importResult }} 条任务
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()

const notifEnabled = ref(true)
const notifBefore = ref('15')
const pomodoroNotif = ref(true)
const notifPermission = ref(Notification?.permission || 'default')
const calSync = ref(localStorage.getItem('dailyclean_cal_sync') === 'true')
const autoLaunch = ref(false)
const menuBar = ref(true)
const followSystem = ref(true)
const themeMode = ref(localStorage.getItem('dailyclean_theme') || 'system')
const showImportModal = ref(false)
const importMode = ref('one')
const importCategory = ref('')
const importing = ref(false)
const importResult = ref(null)

function saveSettings() {
  const s = { notifEnabled, notifBefore, pomodoroNotif, calSync, autoLaunch, menuBar, followSystem }
  localStorage.setItem('dailyclean_settings', JSON.stringify({
    notifEnabled: notifEnabled.value,
    notifBefore: notifBefore.value,
    pomodoroNotif: pomodoroNotif.value,
    calSync: calSync.value,
    autoLaunch: autoLaunch.value,
    menuBar: menuBar.value,
    followSystem: followSystem.value
  }))
  localStorage.setItem('dailyclean_cal_sync', calSync.value ? 'true' : 'false')
}

function loadSettings() {
  try {
    const raw = localStorage.getItem('dailyclean_settings')
    if (raw) {
      const s = JSON.parse(raw)
      notifEnabled.value = s.notifEnabled ?? true
      notifBefore.value = s.notifBefore || '15'
      pomodoroNotif.value = s.pomodoroNotif ?? true
      calSync.value = s.calSync ?? false
      autoLaunch.value = s.autoLaunch ?? false
      menuBar.value = s.menuBar ?? true
      followSystem.value = s.followSystem ?? true
    }
  } catch {}
}

function requestNotifPermission() {
  if ('Notification' in window) {
    Notification.requestPermission().then(p => {
      notifPermission.value = p
    })
  }
}

function changeTheme() {
  if (window.__dailyclean_setTheme) {
    window.__dailyclean_setTheme(themeMode.value)
  }
}

function exportData() {
  const data = {
    tasks: store.tasks,
    categories: store.categories,
    pomodoro: store.pomodoroSessions,
    exportedAt: new Date().toISOString()
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `dailyclean-backup-${new Date().toISOString().split('T')[0]}.json`
  a.click()
  URL.revokeObjectURL(url)
}

function clearData() {
  if (confirm('确定清除所有数据？此操作不可恢复！')) {
    localStorage.removeItem('dailyclean_tasks')
    localStorage.removeItem('dailyclean_pomodoro')
    localStorage.removeItem('dailyclean_completed_today')
    location.reload()
  }
}

async function doImport() {
  importing.value = true
  importResult.value = null

  try {
    // 通过本地 HTTP API 获取备忘录
    const resp = await fetch('/api/notes')
    if (!resp.ok) throw new Error('API 请求失败: ' + resp.status)
    const notes = await resp.json()
    let count = 0

    // 清理 HTML 标签的函数
    const cleanHtml = (str) => {
      if (!str) return ''
      // 移除 HTML 标签
      return str
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .trim()
    }

    for (const line of notes) {
      const sepIndex = line.indexOf('|||')
      let name = sepIndex > 0 ? line.substring(0, sepIndex).trim() : ''
      let body = sepIndex > 0 ? line.substring(sepIndex + 3).trim() : line.trim()
      
      // 清理 HTML
      name = cleanHtml(name)
      body = cleanHtml(body)
      
      // 跳过开头是逗号的（格式错误）
      if (name.startsWith(',')) name = name.substring(1).trim()
      if (!name && !body) continue

      if (importMode.value === 'one') {
        const title = name || body.substring(0, 50) || '备忘录导入'
        store.addTask({
          title: title.substring(0, 200),
          note: body.substring(0, 500),
          categoryId: importCategory.value || null
        })
        count++
      } else {
        // 一键全部：按换行分割，每段作为一条任务
        const lines = (body || name || '').split('\n').filter(l => l.trim())
        for (const l of lines) {
          const t = l.trim()
          if (t.length > 2) {
            store.addTask({ title: t.substring(0, 200), categoryId: importCategory.value || null })
            count++
          }
        }
      }
    }

    importResult.value = count
  } catch (e) {
    importResult.value = 'Error: ' + e.message
  }

  importing.value = false
}

onMounted(() => loadSettings())
</script>
