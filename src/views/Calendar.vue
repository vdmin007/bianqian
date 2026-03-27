<template>
  <div>
    <div class="page-header">
      <div class="page-title">📅 日历</div>
      <div style="display:flex;gap:8px;align-items:center;">
        <span style="font-size:13px;color:var(--text-secondary);">苹果日历</span>
        <label style="display:flex;align-items:center;cursor:pointer;">
          <input type="checkbox" v-model="calSyncEnabled" @change="toggleCalSync" />
        </label>
      </div>
    </div>
    <div class="page-body">
      <!-- 月导航 -->
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;">
        <button class="btn btn-ghost" @click="prevMonth">← 上月</button>
        <div style="font-size:18px;font-weight:700;">{{ year }}年{{ month + 1 }}月</div>
        <button class="btn btn-ghost" @click="nextMonth">下月 →</button>
      </div>

      <!-- 日历网格 -->
      <div class="card" style="padding:16px;">
        <!-- 星期头 -->
        <div class="calendar-grid" style="margin-bottom:8px;">
          <div v-for="d in weekDays" :key="d" class="calendar-day-header">{{ d }}</div>
        </div>
        <!-- 日期 -->
        <div class="calendar-grid">
          <div
            v-for="(day, idx) in calendarDays"
            :key="idx"
            class="calendar-day"
            :class="{
              'today': isToday(day),
              'other-month': !day.currentMonth
            }"
            @click="selectDate(day)"
          >
            <span>{{ day.date }}</span>
            <div v-if="day.tasks.length > 0" class="calendar-dots">
              <div class="calendar-dot" v-for="i in Math.min(day.tasks.length, 3)" :key="i"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 选中日期的任务 -->
      <div class="card" style="margin-top:16px;">
        <div style="font-weight:700;margin-bottom:14px;">
          📋 {{ selectedDateLabel }} 的任务
        </div>
        <div v-if="selectedDayTasks.length === 0" class="empty-state" style="padding:30px 0;">
          <div class="icon">📭</div>
          <div class="text">这天没有任务</div>
        </div>
        <div v-for="task in selectedDayTasks" :key="task.id" class="task-item" @click="openTask(task)">
          <div class="task-check" :class="{ checked: isTaskCompletedOn(task, selectedDate) }" @click.stop="toggleTaskOn(task)">
            <span v-if="isTaskCompletedOn(task, selectedDate)">✓</span>
          </div>
          <div style="flex:1;">
            <div :style="{ textDecoration: isTaskCompletedOn(task, selectedDate) ? 'line-through' : '' }">{{ task.title }}</div>
            <div v-if="getCat(task)" style="font-size:11px;color:var(--text-secondary);">
              <span class="cat-dot" :style="{ background: getCat(task).color }"></span> {{ getCat(task).name }}
            </div>
          </div>
          <span v-if="task.cycleType !== 'once'" class="tag tag-cycle" style="font-size:10px;">{{ store.getCycleLabel(task) }}</span>
        </div>
        <div class="task-item" style="color:var(--accent);font-weight:600;" @click="addForDate">
          <div style="width:22px;height:22px;border-radius:50%;border:2px dashed var(--accent);display:flex;align-items:center;justify-content:center;font-size:16px;">+</div>
          <span>为这天添加任务</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()
const today = new Date()
const year = ref(today.getFullYear())
const month = ref(today.getMonth())
const selectedDate = ref(today.toISOString().split('T')[0])
const calSyncEnabled = ref(localStorage.getItem('dailyclean_cal_sync') === 'true')

const weekDays = ['一', '二', '三', '四', '五', '六', '日']

function prevMonth() {
  if (month.value === 0) { month.value = 11; year.value-- }
  else month.value--
}

function nextMonth() {
  if (month.value === 11) { month.value = 0; year.value++ }
  else month.value++
}

function getDaysInMonth(y, m) {
  return new Date(y, m + 1, 0).getDate()
}

const calendarDays = computed(() => {
  const firstDay = new Date(year.value, month.value, 1)
  // 调整周一为起始
  let startDow = firstDay.getDay() - 1
  if (startDow < 0) startDow = 6
  const daysInMonth = getDaysInMonth(year.value, month.value)
  const prevMonthDays = getDaysInMonth(year.value, month.value === 0 ? 11 : month.value - 1)
  const days = []

  // 上月补齐
  for (let i = startDow - 1; i >= 0; i--) {
    const d = prevMonthDays - i
    const m = month.value === 0 ? 11 : month.value - 1
    const y = month.value === 0 ? year.value - 1 : year.value
    days.push({ date: d, currentMonth: false, year: y, month: m, tasks: getTasksForDate(`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`) })
  }
  // 当月
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year.value}-${String(month.value + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
    days.push({ date: d, currentMonth: true, year: year.value, month: month.value, tasks: getTasksForDate(dateStr) })
  }
  // 下月补齐到42格
  while (days.length < 42) {
    const d = days.length - startDow - daysInMonth + 1
    const m = month.value === 11 ? 0 : month.value + 1
    const y = month.value === 11 ? year.value + 1 : year.value
    days.push({ date: d, currentMonth: false, year: y, month: m, tasks: [] })
  }
  return days
})

function isToday(day) {
  const now = new Date()
  return day.currentMonth && day.date === now.getDate() && day.month === now.getMonth() && day.year === now.getFullYear()
}

function selectDate(day) {
  selectedDate.value = `${day.year}-${String(day.month + 1).padStart(2,'0')}-${String(day.date).padStart(2,'0')}`
}

const selectedDateLabel = computed(() => {
  const [y, m, d] = selectedDate.value.split('-')
  const dayNames = ['周日','周一','周二','周三','周四','周五','周六']
  const dayIndex = new Date(parseInt(y), parseInt(m) - 1, parseInt(d)).getDay()
  return `${parseInt(m)}月${parseInt(d)}日 ${dayNames[dayIndex]}`
})

const selectedDayTasks = computed(() => {
  const dayTasks = []
  store.tasks.forEach(t => {
    if (t.cycleType === 'once') {
      // 一次性任务只在创建日期出现
      if (t.dueDate === selectedDate.value || t.createdAt?.startsWith(selectedDate.value)) {
        dayTasks.push(t)
      }
    } else {
      // 周期性任务判断
      if (shouldShowOnDate(t, selectedDate.value)) {
        dayTasks.push(t)
      }
    }
  })
  return dayTasks
})

function shouldShowOnDate(task, dateStr) {
  const date = new Date(dateStr)
  const dayOfWeek = date.getDay()
  const dayOfMonth = date.getDate()
  const todayStr = new Date().toISOString().split('T')[0]

  switch (task.cycleType) {
    case 'daily':
      return true
    case 'weekly':
      if (!task.cycleValue) return true
      const weeks = Array.isArray(task.cycleValue) ? task.cycleValue : [task.cycleValue]
      return weeks.includes(dayOfWeek)
    case 'monthly':
      if (!task.cycleValue) return true
      return dayOfMonth === parseInt(task.cycleValue)
    case 'yearly':
      if (!task.cycleValue) return false
      const [m, d] = task.cycleValue.split('-')
      return date.getMonth() + 1 === parseInt(m) && dayOfMonth === parseInt(d)
    case 'everyNDays':
      if (!task.cycleValue) return true
      const n = parseInt(task.cycleValue)
      const created = new Date(task.createdAt)
      const daysDiff = Math.floor((date - created) / 86400000)
      return daysDiff >= 0 && daysDiff % n === 0
    default:
      return false
  }
}

function getTasksForDate(dateStr) {
  return store.tasks.filter(t => {
    if (t.cycleType === 'once') {
      return t.dueDate === dateStr || t.createdAt?.startsWith(dateStr)
    }
    return shouldShowOnDate(t, dateStr)
  })
}

function isTaskCompletedOn(task, dateStr) {
  return task.completedDates?.includes(dateStr)
}

function toggleTaskOn(task) {
  const date = new Date(selectedDate.value)
  if (isTaskCompletedOn(task, selectedDate.value)) {
    store.uncompleteTask(task.id, date)
  } else {
    store.completeTask(task.id, date)
  }
}

function getCat(task) { return store.categories.find(c => c.id === task.categoryId) || null }

function toggleCalSync() {
  localStorage.setItem('dailyclean_cal_sync', calSyncEnabled.value ? 'true' : 'false')
}

function openTask(task) {
  // TODO: open task edit modal
}

function addForDate() {
  // TODO: open add task modal with pre-filled date
}
</script>
