<template>
  <div style="display:flex;flex-direction:column;height:100%;">
    <!-- 快速添加区 -->
    <div class="quick-add-zone">
      <div class="quick-add-hint">📌 按住输入，快速添加待办</div>
      <div class="quick-add-form">
        <input
          ref="quickInputRef"
          v-model="quickTitle"
          class="input"
          placeholder="写下今天要做什么..."
          @keydown.enter="doQuickAdd"
        />
        <select v-model="quickCategory" class="select">
          <option value="">分类</option>
          <option v-for="c in store.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <select v-model="quickCycle" class="select">
          <option value="once">一次性</option>
          <option value="daily">每日</option>
          <option value="weekly">每周</option>
          <option value="monthly">每月</option>
          <option value="yearly">每年</option>
          <option value="everyNDays">每N天</option>
        </select>
        <select v-model="quickQuadrant" class="select">
          <option value="">象限</option>
          <option v-for="q in store.quadrants" :key="q.id" :value="q.id">{{ q.name }}</option>
        </select>
        <button class="btn btn-primary" @click="doQuickAdd">+ 添加</button>
      </div>
      <!-- 周期性额外设置 -->
      <div v-if="quickCycle !== 'once'" style="margin-top:8px;">
        <div v-if="quickCycle === 'weekly'" style="display:flex;gap:8px;align-items:center;">
          <span style="font-size:12px;color:var(--text-secondary)">每周：</span>
          <label v-for="d in weekDays" :key="d.value" style="display:flex;align-items:center;gap:4px;font-size:13px;cursor:pointer;">
            <input type="checkbox" :value="d.value" v-model="quickWeekDays" /> {{ d.label }}
          </label>
        </div>
        <div v-else-if="quickCycle === 'monthly'" style="display:flex;gap:8px;align-items:center;">
          <span style="font-size:12px;color:var(--text-secondary)">每月：</span>
          <input type="number" min="1" max="31" v-model.number="quickDayNum" class="input" style="width:80px;" placeholder="几号" />
          <span style="font-size:12px;">号</span>
        </div>
        <div v-else-if="quickCycle === 'yearly'" style="display:flex;gap:8px;align-items:center;">
          <span style="font-size:12px;color:var(--text-secondary)">每年：</span>
          <input type="month" v-model="quickYearMonth" class="input" style="width:160px;" />
        </div>
        <div v-else-if="quickCycle === 'everyNDays'" style="display:flex;gap:8px;align-items:center;">
          <span style="font-size:12px;color:var(--text-secondary)">每</span>
          <input type="number" min="1" max="365" v-model.number="quickNDay" class="input" style="width:80px;" placeholder="天数" />
          <span style="font-size:12px;">天</span>
        </div>
      </div>
    </div>

    <!-- 页面主体：左侧筛选 + 右侧任务 -->
    <div class="two-col" style="flex:1;overflow:hidden;">
      <!-- 左侧筛选 -->
      <div class="col-sidebar" style="overflow-y:auto;">
        <div class="section-divider">📂 分类筛选</div>
        <div
          class="filter-category-item"
          :class="{ active: filterCategory === '' }"
          @click="filterCategory = ''"
        >
          <span>●</span> 全部
        </div>
        <div
          v-for="c in store.categories"
          :key="c.id"
          class="filter-category-item"
          :class="{ active: filterCategory === c.id }"
          @click="filterCategory = filterCategory === c.id ? '' : c.id"
        >
          <span class="cat-dot" :style="{ background: c.color }"></span>
          {{ c.name }}
        </div>

        <div class="section-divider">🎯 四象限</div>
        <div
          v-for="q in store.quadrants"
          :key="q.id"
          class="filter-quadrant-item"
          :style="{ color: filterQuadrant === q.id ? q.color : '' }"
          @click="filterQuadrant = filterQuadrant === q.id ? '' : q.id"
        >
          <span class="quadrant-dot" :style="{ background: q.color }"></span>
          {{ q.name }}
        </div>

        <div class="section-divider" style="margin-top:24px;">🍅 番茄钟</div>
        <div class="task-item" @click="$router.push('/pomodoro')" style="font-size:13px;">
          🍅 打开番茄时钟
        </div>
      </div>

      <!-- 右侧任务列表 -->
      <div class="col-main" style="padding:20px 24px;overflow-y:auto;">
        <!-- 今日统计 -->
        <div class="card" style="display:flex;align-items:center;justify-content:space-between;padding:14px 20px;">
          <div>
            <span style="font-size:22px;font-weight:700;">{{ todayDateStr }}</span>
            <span style="font-size:14px;color:var(--text-secondary);margin-left:12px;">{{ todayWeekday }}</span>
          </div>
          <div style="display:flex;align-items:center;gap:16px;">
            <div style="font-size:14px;color:var(--text-secondary);">
              ✅ 已完成 <strong>{{ store.todayCompleted }}</strong> / {{ filteredTodayTasks.length }}
            </div>
            <div style="font-size:14px;color:var(--text-secondary);">
              🍅 {{ store.todayPomodoroCount }}个番茄
            </div>
          </div>
        </div>

        <!-- 一次性待办 -->
        <div class="section-divider" style="display:flex;align-items:center;gap:8px;">
          💎 一次性待办
          <button class="btn btn-ghost" style="font-size:11px;padding:4px 8px;margin-left:auto;" @click="hideCompleted = !hideCompleted">
            {{ hideCompleted ? '👁️ 显示已完成' : '🙈 隐藏已完成' }}
          </button>
        </div>
        <div v-if="filteredOneTimeTasks.length === 0" class="empty-state">
          <div class="icon">✨</div>
          <div class="text">今天没有一次性待办了</div>
        </div>
        <div v-for="task in filteredOneTimeTasks" :key="task.id" class="task-item" @click="openTask(task)">
          <div class="task-check" :class="{ checked: isCompleted(task) }" @click.stop="toggleTask(task)">
            <span v-if="isCompleted(task)">✓</span>
          </div>
          <div class="task-title" :style="{ textDecoration: isCompleted(task) ? 'line-through' : '' }">
            {{ task.title }}
          </div>
          <div class="task-meta">
            <span v-if="getCat(task)" class="tag tag-category">
              <span class="cat-dot" :style="{ background: getCat(task).color }"></span>
              {{ getCat(task).name }}
            </span>
            <span v-if="task.quadrantId" class="tag" :style="{ background: getQ(task)?.color + '22', color: getQ(task)?.color }">
              {{ getQ(task)?.name }}
            </span>
          </div>
        </div>

        <!-- 周期性待办 -->
        <div class="section-divider" style="display:flex;align-items:center;gap:8px;">
          🔄 周期性待办
          <button class="btn btn-ghost" style="font-size:11px;padding:4px 8px;margin-left:auto;" @click="hideCompleted = !hideCompleted">
            {{ hideCompleted ? '👁️ 显示已完成' : '🙈 隐藏已完成' }}
          </button>
        </div>
        <div v-if="filteredCycleTasks.length === 0" class="empty-state">
          <div class="icon">🔁</div>
          <div class="text">没有周期性待办</div>
        </div>
        <div v-for="task in filteredCycleTasks" :key="task.id" class="task-item" @click="openTask(task)">
          <div class="task-check" :class="{ checked: isCompleted(task) }" @click.stop="toggleTask(task)">
            <span v-if="isCompleted(task)">✓</span>
          </div>
          <div class="task-title" :style="{ textDecoration: isCompleted(task) ? 'line-through' : '' }">
            {{ task.title }}
          </div>
          <div class="task-meta">
            <span class="tag tag-cycle">{{ store.getCycleLabel(task) }}</span>
            <span v-if="getCat(task)" class="tag tag-category">
              <span class="cat-dot" :style="{ background: getCat(task).color }"></span>
              {{ getCat(task).name }}
            </span>
          </div>
        </div>

        <!-- 新增按钮 -->
        <div class="task-item" style="color:var(--accent);font-weight:600;" @click="showAddModal = true">
          <div style="width:22px;height:22px;border-radius:50%;border:2px dashed var(--accent);display:flex;align-items:center;justify-content:center;font-size:16px;">+</div>
          <span>添加待办</span>
        </div>
      </div>
    </div>

    <!-- 添加/编辑模态框 -->
    <div v-if="showAddModal || editingTask" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-title">{{ editingTask ? '编辑待办' : '添加待办' }}</div>

        <div class="form-group">
          <label class="form-label">标题 *</label>
          <input v-model="form.title" class="input" placeholder="输入待办标题..." />
        </div>

        <div class="form-group">
          <label class="form-label">备注</label>
          <input v-model="form.note" class="input" placeholder="备注信息（可选）..." />
        </div>

        <div class="form-row">
          <div class="form-group" style="flex:1;">
            <label class="form-label">分类</label>
            <select v-model="form.categoryId" class="select" style="width:100%;">
              <option value="">无分类</option>
              <option v-for="c in store.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </div>
          <div class="form-group" style="flex:1;">
            <label class="form-label">四象限</label>
            <select v-model="form.quadrantId" class="select" style="width:100%;">
              <option value="">无象限</option>
              <option v-for="q in store.quadrants" :key="q.id" :value="q.id">{{ q.name }}</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">周期</label>
          <select v-model="form.cycleType" class="select" style="width:100%;">
            <option v-for="(v, k) in store.cycleTypes" :key="k" :value="k">{{ v.icon }} {{ v.label }}</option>
          </select>
        </div>

        <div v-if="form.cycleType === 'weekly'" class="form-group">
          <label class="form-label">选择星期</label>
          <div style="display:flex;gap:8px;">
            <label v-for="d in weekDays" :key="d.value" style="display:flex;align-items:center;gap:4px;font-size:13px;cursor:pointer;">
              <input type="checkbox" :value="d.value" v-model="form.cycleWeekDays" />
              {{ d.label }}
            </label>
          </div>
        </div>

        <div v-if="form.cycleType === 'monthly'" class="form-group">
          <label class="form-label">每月几号</label>
          <input type="number" min="1" max="31" v-model.number="form.cycleDayNum" class="input" style="width:100px;" placeholder="1-31" />
        </div>

        <div v-if="form.cycleType === 'yearly'" class="form-group">
          <label class="form-label">每年几月几日</label>
          <input type="month" v-model="form.cycleYearMonth" class="input" style="width:180px;" />
        </div>

        <div v-if="form.cycleType === 'everyNDays'" class="form-group">
          <label class="form-label">每隔几天</label>
          <input type="number" min="1" max="365" v-model.number="form.cycleNDay" class="input" style="width:100px;" />
        </div>

        <div class="form-group">
          <label class="form-label">截止日期</label>
          <input type="date" v-model="form.dueDate" class="input" style="width:180px;" />
        </div>

        <div class="modal-actions">
          <button v-if="editingTask" class="btn btn-danger" @click="confirmDelete">删除</button>
          <div style="flex:1"></div>
          <button class="btn btn-ghost" @click="closeModal">取消</button>
          <button class="btn btn-primary" @click="saveTask" :disabled="!form.title.trim()">
            {{ editingTask ? '保存' : '添加' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 确认删除弹窗 -->
    <div v-if="showDeleteConfirm" class="modal-overlay">
      <div class="modal" style="max-width:320px;text-align:center;">
        <div style="font-size:32px;margin-bottom:12px;">🗑️</div>
        <div class="modal-title" style="margin-bottom:8px;">确认删除</div>
        <div style="font-size:14px;color:var(--text-secondary);margin-bottom:24px;">
          此操作不可恢复。
        </div>
        <div class="modal-actions" style="justify-content:center;gap:12px;">
          <button class="btn btn-ghost" @click="showDeleteConfirm = false">取消</button>
          <button class="btn btn-danger" @click="doDeleteConfirmed">确认删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, reactive } from 'vue'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()

const quickTitle = ref('')
const quickCategory = ref('')
const quickCycle = ref('once')
const quickQuadrant = ref('')
const quickWeekDays = ref([])
const quickDayNum = ref(1)
const quickYearMonth = ref('')
const quickNDay = ref(3)
const quickInputRef = ref(null)

const filterCategory = ref('')
const filterQuadrant = ref('')
const hideCompleted = ref(false)
const showAddModal = ref(false)
const editingTask = ref(null)
const showDeleteConfirm = ref(false)
const pendingDeleteId = ref(null)

const form = reactive({
  title: '', note: '', categoryId: '', quadrantId: '',
  cycleType: 'once', cycleWeekDays: [], cycleDayNum: 1,
  cycleYearMonth: '', cycleNDay: 3, dueDate: ''
})

const weekDays = [
  { value: 1, label: '一' }, { value: 2, label: '二' }, { value: 3, label: '三' },
  { value: 4, label: '四' }, { value: 5, label: '五' }, { value: 6, label: '六' }, { value: 0, label: '日' }
]

const todayDateStr = computed(() => {
  const d = new Date()
  return `${d.getMonth() + 1}月${d.getDate()}日`
})

const todayWeekday = computed(() => {
  const days = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  return days[new Date().getDay()]
})

const filteredTodayTasks = computed(() => {
  return store.todayTasks.filter(t => {
    if (filterCategory.value && t.categoryId !== filterCategory.value) return false
    if (filterQuadrant.value && t.quadrantId !== filterQuadrant.value) return false
    if (hideCompleted.value && isCompleted(t)) return false
    return true
  })
})

const filteredOneTimeTasks = computed(() => filteredTodayTasks.value.filter(t => t.cycleType === 'once'))
const filteredCycleTasks = computed(() => filteredTodayTasks.value.filter(t => t.cycleType !== 'once'))

function isCompleted(task) {
  const today = new Date().toISOString().split('T')[0]
  return task.completedDates.includes(today)
}

function toggleTask(task) {
  const today = new Date()
  if (isCompleted(task)) {
    store.uncompleteTask(task.id, today)
  } else {
    store.completeTask(task.id, today)
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('✅ 任务完成', { body: task.title })
    }
  }
}

function getCat(task) {
  return store.categories.find(c => c.id === task.categoryId) || null
}

function getQ(task) {
  return store.quadrants.find(q => q.id === task.quadrantId) || null
}

function openTask(task) {
  Object.assign(form, {
    title: task.title,
    note: task.note || '',
    categoryId: task.categoryId || '',
    quadrantId: task.quadrantId || '',
    cycleType: task.cycleType || 'once',
    cycleWeekDays: Array.isArray(task.cycleValue) ? task.cycleValue : [],
    cycleDayNum: task.cycleType === 'monthly' && task.cycleValue ? parseInt(task.cycleValue) : 1,
    cycleYearMonth: task.cycleType === 'yearly' && task.cycleValue ? task.cycleValue : '',
    cycleNDay: task.cycleType === 'everyNDays' && task.cycleValue ? parseInt(task.cycleValue) : 3,
    dueDate: task.dueDate || ''
  })
  editingTask.value = task
}

function closeModal() {
  showAddModal.value = false
  editingTask.value = null
  Object.assign(form, { title: '', note: '', categoryId: '', quadrantId: '', cycleType: 'once', cycleWeekDays: [], cycleDayNum: 1, cycleYearMonth: '', cycleNDay: 3, dueDate: '' })
}

function getCycleValue() {
  switch (form.cycleType) {
    case 'weekly': return form.cycleWeekDays
    case 'monthly': return form.cycleDayNum.toString()
    case 'yearly': return form.cycleYearMonth ? form.cycleYearMonth.replace('-', '-') : null
    case 'everyNDays': return form.cycleNDay.toString()
    default: return null
  }
}

function saveTask() {
  const taskData = {
    title: form.title.trim(),
    note: form.note,
    categoryId: form.categoryId || null,
    quadrantId: form.quadrantId || null,
    cycleType: form.cycleType,
    cycleValue: getCycleValue(),
    dueDate: form.dueDate || null
  }
  if (editingTask.value) {
    store.updateTask(editingTask.value.id, taskData)
  } else {
    store.addTask(taskData)
  }
  closeModal()
}

function confirmDelete() {
  pendingDeleteId.value = editingTask.value?.id
  showDeleteConfirm.value = true
}

function doDeleteConfirmed() {
  if (pendingDeleteId.value) {
    store.deleteTask(pendingDeleteId.value)
    editingTask.value = null
    showDeleteConfirm.value = false
    pendingDeleteId.value = null
  }
}

function doQuickAdd() {
  if (!quickTitle.value.trim()) return
  const cycleValue = (() => {
    switch (quickCycle.value) {
      case 'weekly': return quickWeekDays.value.length ? quickWeekDays.value : null
      case 'monthly': return quickDayNum.value.toString()
      case 'yearly': return quickYearMonth.value || null
      case 'everyNDays': return quickNDay.value.toString()
      default: return null
    }
  })()
  store.addTask({
    title: quickTitle.value.trim(),
    categoryId: quickCategory.value || null,
    quadrantId: quickQuadrant.value || null,
    cycleType: quickCycle.value,
    cycleValue
  })
  quickTitle.value = ''
}

onMounted(() => {
  quickInputRef.value?.focus()
})
</script>
