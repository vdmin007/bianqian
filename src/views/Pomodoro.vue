<template>
  <div>
    <div class="page-header">
      <div class="page-title">🍅 番茄时钟</div>
    </div>
    <div class="page-body" style="display:flex;flex-direction:column;align-items:center;">
      <!-- 关联任务 -->
      <div style="margin-bottom:20px;text-align:center;">
        <div style="font-size:13px;color:var(--text-secondary);margin-bottom:8px;">关联任务</div>
        <select v-model="activeTaskId" class="select" style="min-width:200px;font-size:14px;">
          <option value="">不关联</option>
          <option v-for="t in store.tasks" :key="t.id" :value="t.id">{{ t.title }}</option>
        </select>
      </div>

      <!-- 计时器 -->
      <div class="pomodoro-timer">
        <div class="timer-display">{{ formatTime(timeLeft) }}</div>
        <div class="timer-label">
          {{ phase === 'focus' ? '🔴 专注中' : phase === 'shortBreak' ? '💚 短休息' : '💙 长休息' }}
        </div>
      </div>

      <!-- 控制按钮 -->
      <div class="timer-controls">
        <button v-if="!running" class="btn btn-primary" style="padding:12px 32px;font-size:15px;" @click="start">
          {{ phase === 'focus' ? '▶ 开始专注' : '▶ 开始休息' }}
        </button>
        <button v-else class="btn btn-ghost" style="padding:12px 28px;font-size:15px;" @click="pause">⏸ 暂停</button>
        <button class="btn btn-ghost" style="padding:12px 20px;" @click="reset">↺ 重置</button>
        <button v-if="phase !== 'focus'" class="btn btn-ghost" style="padding:12px 20px;" @click="skip">⏭ 跳过</button>
      </div>

      <!-- 统计 -->
      <div class="card" style="width:100%;max-width:500px;margin-top:32px;">
        <div style="display:flex;justify-content:space-around;">
          <div style="text-align:center;">
            <div style="font-size:32px;font-weight:700;color:var(--accent);">{{ store.todayPomodoroCount }}</div>
            <div style="font-size:12px;color:var(--text-secondary);">今日番茄</div>
          </div>
          <div style="width:1px;background:var(--border);"></div>
          <div style="text-align:center;">
            <div style="font-size:32px;font-weight:700;color:var(--accent);">{{ store.todayPomodoroMinutes }}</div>
            <div style="font-size:12px;color:var(--text-secondary);">专注分钟</div>
          </div>
          <div style="width:1px;background:var(--border);"></div>
          <div style="text-align:center;">
            <div style="font-size:32px;font-weight:700;color:var(--accent);">{{ completedToday }}</div>
            <div style="font-size:12px;color:var(--text-secondary);">完成任务</div>
          </div>
        </div>
      </div>

      <!-- 设置 -->
      <div class="card" style="width:100%;max-width:500px;margin-top:16px;">
        <div class="card-title">⚙️ 番茄设置</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
          <div>
            <div style="font-size:12px;color:var(--text-secondary);margin-bottom:6px;">专注时长</div>
            <select v-model="settings.focusDuration" class="select" style="width:100%;" @change="saveSettings">
              <option value="15">15 分钟</option>
              <option value="20">20 分钟</option>
              <option value="25">25 分钟</option>
              <option value="30">30 分钟</option>
              <option value="45">45 分钟</option>
              <option value="60">60 分钟</option>
            </select>
          </div>
          <div>
            <div style="font-size:12px;color:var(--text-secondary);margin-bottom:6px;">短休息</div>
            <select v-model="settings.shortBreak" class="select" style="width:100%;" @change="saveSettings">
              <option value="3">3 分钟</option>
              <option value="5">5 分钟</option>
              <option value="8">8 分钟</option>
              <option value="10">10 分钟</option>
            </select>
          </div>
          <div>
            <div style="font-size:12px;color:var(--text-secondary);margin-bottom:6px;">长休息</div>
            <select v-model="settings.longBreak" class="select" style="width:100%;" @change="saveSettings">
              <option value="10">10 分钟</option>
              <option value="15">15 分钟</option>
              <option value="20">20 分钟</option>
              <option value="30">30 分钟</option>
            </select>
          </div>
          <div>
            <div style="font-size:12px;color:var(--text-secondary);margin-bottom:6px;">长休息间隔</div>
            <select v-model="settings.longBreakInterval" class="select" style="width:100%;" @change="saveSettings">
              <option value="2">每2个番茄</option>
              <option value="3">每3个番茄</option>
              <option value="4">每4个番茄</option>
              <option value="5">每5个番茄</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()

const defaultSettings = {
  focusDuration: 25,
  shortBreak: 5,
  longBreak: 15,
  longBreakInterval: 4
}

const settings = ref({ ...defaultSettings })
const phase = ref('focus') // 'focus' | 'shortBreak' | 'longBreak'
const running = ref(false)
const activeTaskId = ref('')
const timeLeft = ref(25 * 60)
let timer = null

function loadSettings() {
  try {
    const raw = localStorage.getItem('dailyclean_pomodoro_settings')
    if (raw) settings.value = JSON.parse(raw)
  } catch {}
  timeLeft.value = settings.value.focusDuration * 60
}

function saveSettings() {
  localStorage.setItem('dailyclean_pomodoro_settings', JSON.stringify(settings.value))
  if (!running.value) {
    if (phase.value === 'focus') timeLeft.value = settings.value.focusDuration * 60
    else if (phase.value === 'shortBreak') timeLeft.value = settings.value.shortBreak * 60
    else timeLeft.value = settings.value.longBreak * 60
  }
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

function start() {
  running.value = true
  timer = setInterval(() => {
    timeLeft.value--
    if (timeLeft.value <= 0) onPhaseEnd()
  }, 1000)
}

function pause() {
  running.value = false
  clearInterval(timer)
}

function reset() {
  pause()
  phase.value = 'focus'
  timeLeft.value = settings.value.focusDuration * 60
}

function skip() {
  pause()
  nextPhase()
}

function nextPhase() {
  if (phase.value === 'focus') {
    // 专注结束
    const count = store.todayPomodoroCount + 1
    store.addPomodoroSession(activeTaskId.value || null, settings.value.focusDuration)
    if (count % settings.value.longBreakInterval === 0) {
      phase.value = 'longBreak'
      timeLeft.value = settings.value.longBreak * 60
    } else {
      phase.value = 'shortBreak'
      timeLeft.value = settings.value.shortBreak * 60
    }
  } else {
    phase.value = 'focus'
    timeLeft.value = settings.value.focusDuration * 60
  }
}

function onPhaseEnd() {
  pause()
  if ('Notification' in window && Notification.permission === 'granted') {
    const msg = phase.value === 'focus' ? '专注时间结束，该休息了！' : '休息结束，开始专注！'
    new Notification('🍅 番茄钟', { body: msg })
  }
  if (window.electronAPI) {
    window.electronAPI.showNotification(
      '🍅 番茄钟',
      phase.value === 'focus' ? '专注时间结束，该休息了！' : '休息结束，开始专注！'
    )
  }
  nextPhase()
}

const completedToday = computed(() => store.todayCompleted)

onMounted(() => loadSettings())
onUnmounted(() => { if (timer) clearInterval(timer) })
</script>
