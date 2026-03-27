import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const STORAGE_KEY = 'dailyclean_tasks'

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function saveToStorage(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export const useTaskStore = defineStore('tasks', () => {
  // ── 分类 ──────────────────────────────────────────
  const categories = ref([
    { id: 'work', name: '工作', color: '#34C759' },
    { id: 'personal', name: '个人', color: '#007AFF' },
    { id: 'study', name: '学习', color: '#AF52DE' },
    { id: 'health', name: '健康', color: '#FF9500' }
  ])

  // ── 四象限 ─────────────────────────────────────────
  const quadrants = ref([
    { id: 'q1', name: '重要且紧急', label: '立即执行', color: '#FF3B30' },
    { id: 'q2', name: '重要不紧急', label: '计划处理', color: '#FFCC00' },
    { id: 'q3', name: '紧急不重要', label: '委托他人', color: '#FF9500' },
    { id: 'q4', name: '不重要不紧急', label: '考虑删除', color: '#8E8E93' }
  ])

  // ── 周期类型 ───────────────────────────────────────
  const cycleTypes = {
    once: { label: '一次性', icon: '💎' },
    daily: { label: '每日', icon: '💧' },
    weekly: { label: '每周', icon: '📅' },
    monthly: { label: '每月', icon: '📆' },
    yearly: { label: '每年', icon: '🗓️' },
    everyNDays: { label: '每N天', icon: '🔄' }
  }

  // ── 任务 ───────────────────────────────────────────
  const tasks = ref(loadFromStorage() || [])
  const completedToday = ref(loadFromStorage() ? (localStorage.getItem('dailyclean_completed_today') || '') : '')

  function persist() {
    saveToStorage(tasks.value)
  }

  // ── 任务操作 ───────────────────────────────────────
  function addTask(task) {
    tasks.value.push({
      id: Date.now().toString(),
      title: task.title,
      note: task.note || '',
      categoryId: task.categoryId || null,
      quadrantId: task.quadrantId || null,
      cycleType: task.cycleType || 'once',
      cycleValue: task.cycleValue || null, // 周几/月几/每几天数
      addedToToday: false,
      dueDate: task.dueDate || null,
      createdAt: new Date().toISOString(),
      completedDates: []
    })
    persist()
  }

  function updateTask(id, updates) {
    const idx = tasks.value.findIndex(t => t.id === id)
    if (idx !== -1) {
      tasks.value[idx] = { ...tasks.value[idx], ...updates }
      persist()
    }
  }

  function deleteTask(id) {
    tasks.value = tasks.value.filter(t => t.id !== id)
    persist()
  }

  function completeTask(id, date = new Date()) {
    const idx = tasks.value.findIndex(t => t.id === id)
    if (idx !== -1) {
      const dateKey = date.toISOString().split('T')[0]
      if (!tasks.value[idx].completedDates.includes(dateKey)) {
        tasks.value[idx].completedDates.push(dateKey)
      }
      persist()
    }
  }

  function uncompleteTask(id, date = new Date()) {
    const idx = tasks.value.findIndex(t => t.id === id)
    if (idx !== -1) {
      const dateKey = date.toISOString().split('T')[0]
      tasks.value[idx].completedDates = tasks.value[idx].completedDates.filter(d => d !== dateKey)
      persist()
    }
  }

  // ── 今日过滤 ───────────────────────────────────────
  function shouldShowToday(task) {
    const today = new Date()
    const todayStr = today.toISOString().split('T')[0]
    const dayOfWeek = today.getDay() // 0=周日
    const dayOfMonth = today.getDate()
    const month = today.getMonth() + 1
    const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 86400000)

    switch (task.cycleType) {
      case 'once':
        return !task.completedDates.includes(todayStr)
      case 'daily':
        return !task.completedDates.includes(todayStr)
      case 'weekly':
        if (!task.cycleValue) return !task.completedDates.includes(todayStr)
        const weeks = Array.isArray(task.cycleValue) ? task.cycleValue : [task.cycleValue]
        return weeks.includes(dayOfWeek) && !task.completedDates.includes(todayStr)
      case 'monthly':
        if (!task.cycleValue) return !task.completedDates.includes(todayStr)
        const months = Array.isArray(task.cycleValue) ? task.cycleValue : [task.cycleValue]
        return months.includes(dayOfMonth) && !task.completedDates.includes(todayStr)
      case 'yearly':
        if (!task.cycleValue) return !task.completedDates.includes(todayStr)
        const [m, d] = task.cycleValue.split('-')
        return today.getMonth() + 1 === parseInt(m) && today.getDate() === parseInt(d) && !task.completedDates.includes(todayStr)
      case 'everyNDays':
        if (!task.cycleValue) return !task.completedDates.includes(todayStr)
        const n = parseInt(task.cycleValue)
        const lastCompleted = task.completedDates[task.completedDates.length - 1]
        if (!lastCompleted) return true
        const lastDate = new Date(lastCompleted)
        const daysSince = Math.floor((today - lastDate) / 86400000)
        return daysSince >= n
      default:
        return !task.completedDates.includes(todayStr)
    }
  }

  function getCycleLabel(task) {
    switch (task.cycleType) {
      case 'once': return '一次性'
      case 'daily': return '每日'
      case 'weekly':
        if (!task.cycleValue) return '每周'
        const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
        const vals = Array.isArray(task.cycleValue) ? task.cycleValue : [task.cycleValue]
        return '每周' + vals.map(v => days[parseInt(v)]).join('、').replace(/周日/g, '天').replace(/周一/g, '一').replace(/周二/g, '二').replace(/周三/g, '三').replace(/周四/g, '四').replace(/周五/g, '五').replace(/周六/g, '六')
      case 'monthly':
        if (!task.cycleValue) return '每月'
        return '每月' + task.cycleValue + '号'
      case 'yearly':
        if (!task.cycleValue) return '每年'
        return '每年' + task.cycleValue.replace('-', '月') + '日'
      case 'everyNDays':
        return `每${task.cycleValue}天`
      default: return ''
    }
  }

  const todayTasks = computed(() => tasks.value.filter(t => shouldShowToday(t)))
  const todayOneTimeTasks = computed(() => todayTasks.value.filter(t => t.cycleType === 'once'))
  const todayCycleTasks = computed(() => todayTasks.value.filter(t => t.cycleType !== 'once'))

  const q1Tasks = computed(() => tasks.value.filter(t => t.quadrantId === 'q1'))
  const q2Tasks = computed(() => tasks.value.filter(t => t.quadrantId === 'q2'))
  const q3Tasks = computed(() => tasks.value.filter(t => t.quadrantId === 'q3'))
  const q4Tasks = computed(() => tasks.value.filter(t => t.quadrantId === 'q4'))

  const todayCompleted = computed(() => {
    const today = new Date().toISOString().split('T')[0]
    return tasks.value.filter(t => t.completedDates.includes(today)).length
  })

  // ── 分类操作 ───────────────────────────────────────
  function addCategory(name, color) {
    categories.value.push({ id: Date.now().toString(), name, color })
  }

  function updateCategory(id, updates) {
    const idx = categories.value.findIndex(c => c.id === id)
    if (idx !== -1) categories.value[idx] = { ...categories.value[idx], ...updates }
  }

  function deleteCategory(id, mode = 'delete', targetId = null) {
    switch (mode) {
      case 'move':
        tasks.value.forEach(t => {
          if (t.categoryId === id) t.categoryId = targetId
        })
        break
      case 'new':
        const newCatId = Date.now().toString()
        tasks.value.forEach(t => {
          if (t.categoryId === id) t.categoryId = newCatId
        })
        categories.value.push({ id: newCatId, name: '新分类', color: '#8E8E93' })
        break
      case 'delete':
      default:
        tasks.value.forEach(t => {
          if (t.categoryId === id) t.categoryId = null
        })
    }
    categories.value = categories.value.filter(c => c.id !== id)
    persist()
  }

  // ── 番茄钟 ─────────────────────────────────────────
  const pomodoroSessions = ref(JSON.parse(localStorage.getItem('dailyclean_pomodoro') || '[]'))

  function addPomodoroSession(taskId, duration) {
    const today = new Date().toISOString().split('T')[0]
    pomodoroSessions.value.push({ id: Date.now().toString(), taskId, duration, date: today, createdAt: new Date().toISOString() })
    localStorage.setItem('dailyclean_pomodoro', JSON.stringify(pomodoroSessions.value))
  }

  const todayPomodoros = computed(() => {
    const today = new Date().toISOString().split('T')[0]
    return pomodoroSessions.value.filter(s => s.date === today)
  })

  const todayPomodoroCount = computed(() => todayPomodoros.value.length)
  const todayPomodoroMinutes = computed(() => todayPomodoros.value.reduce((s, p) => s + p.duration, 0))

  return {
    tasks, categories, quadrants, cycleTypes,
    todayTasks, todayOneTimeTasks, todayCycleTasks,
    q1Tasks, q2Tasks, q3Tasks, q4Tasks,
    todayCompleted, todayPomodoroCount, todayPomodoroMinutes,
    todayPomodoros, pomodoroSessions,
    addTask, updateTask, deleteTask, completeTask, uncompleteTask,
    addCategory, updateCategory, deleteCategory,
    addPomodoroSession, shouldShowToday, getCycleLabel
  }
})
