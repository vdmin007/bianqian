<template>
  <div style="display:flex;flex-direction:column;height:100%;">
    <div class="page-header">
      <div class="page-title">🎯 四象限</div>
      <button class="btn btn-ghost" style="font-size:12px;" @click="hideCompleted = !hideCompleted">
        {{ hideCompleted ? '👁️ 显示已完成' : '🙈 隐藏已完成' }}
      </button>
    </div>
    <div class="page-body" style="flex:1;overflow-y:auto;padding:16px;">
      <div class="quadrant-grid">
        <div v-for="q in quadrants" :key="q.id" class="quadrant-card">
          <div class="quadrant-header">
            <div class="quadrant-dot" :style="{ background: 'var(--accent)' }"></div>
            <div>
              <div class="quadrant-name" style="color:var(--accent);">{{ q.name }}</div>
              <div class="quadrant-desc">{{ q.label }}</div>
            </div>
            <div style="margin-left:auto;font-size:12px;color:var(--text-secondary);">{{ getTasks(q.id).length }}项</div>
          </div>
          <div class="quadrant-tasks">
            <div v-if="getTasks(q.id).length === 0" class="empty-state" style="padding:20px 0;">
              <div style="font-size:24px;">{{ q.icon }}</div>
              <div style="font-size:12px;">暂无任务</div>
            </div>
            <div
              v-for="task in getTasks(q.id)"
              :key="task.id"
              class="task-item"
              style="padding:8px 10px;"
              @click="openTask(task)"
            >
              <div class="task-check" :class="{ checked: isCompleted(task) }" @click.stop="toggleTask(task)">
                <span v-if="isCompleted(task)">✓</span>
              </div>
              <div class="task-title" style="font-size:13px;" :style="{ textDecoration: isCompleted(task) ? 'line-through' : '' }">
                {{ task.title }}
              </div>
              <span v-if="task.cycleType !== 'once'" class="tag tag-cycle" style="font-size:10px;">{{ store.getCycleLabel(task) }}</span>
            </div>
            <div class="task-item" style="color:var(--accent);font-size:13px;" @click="showAddFor = q.id">
              <div style="width:20px;height:20px;border-radius:50%;border:1.5px dashed currentColor;display:flex;align-items:center;justify-content:center;">+</div>
              <span>添加任务</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加模态框 -->
    <div v-if="showAddFor" class="modal-overlay" @click.self="showAddFor = null">
      <div class="modal">
        <div class="modal-title">添加到 {{ getQ(showAddFor)?.name }}</div>
        <div class="form-group">
          <label class="form-label">任务标题 *</label>
          <input v-model="form.title" class="input" placeholder="输入任务..." @keydown.enter="saveAdd" />
        </div>
        <div class="form-group">
          <label class="form-label">周期</label>
          <select v-model="form.cycleType" class="select" style="width:100%;">
            <option v-for="(v, k) in store.cycleTypes" :key="k" :value="k">{{ v.icon }} {{ v.label }}</option>
          </select>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" @click="showAddFor = null">取消</button>
          <button class="btn btn-primary" @click="saveAdd" :disabled="!form.title.trim()">添加</button>
        </div>
      </div>
    </div>

    <!-- 编辑模态框 -->
    <div v-if="editingTask" class="modal-overlay" @click.self="editingTask = null">
      <div class="modal">
        <div class="modal-title">编辑任务</div>
        <div class="form-group">
          <label class="form-label">标题</label>
          <input v-model="editingTask.title" class="input" />
        </div>
        <div class="form-group">
          <label class="form-label">象限</label>
          <select v-model="editingTask.quadrantId" class="select" style="width:100%;">
            <option value="">无象限</option>
            <option v-for="q in quadrants" :key="q.id" :value="q.id">{{ q.name }}</option>
          </select>
        </div>
        <div class="modal-actions">
          <button class="btn btn-danger" @click="confirmDelete">删除</button>
          <div style="flex:1"></div>
          <button class="btn btn-ghost" @click="editingTask = null">取消</button>
          <button class="btn btn-primary" @click="saveEdit">保存</button>
        </div>
      </div>
    </div>

    <!-- 自定义确认删除弹窗 -->
    <div v-if="showDeleteConfirm" class="modal-overlay">
      <div class="modal" style="max-width:320px;text-align:center;">
        <div style="font-size:32px;margin-bottom:12px;">🗑️</div>
        <div class="modal-title" style="margin-bottom:8px;">确认删除</div>
        <div style="font-size:14px;color:var(--text-secondary);margin-bottom:24px;">
          删除「{{ pendingDeleteTask?.title }}」？<br>此操作不可恢复。
        </div>
        <div class="modal-actions" style="justify-content:center;gap:12px;">
          <button class="btn btn-ghost" @click="showDeleteConfirm = false">取消</button>
          <button class="btn btn-danger" @click="doDelete">确认删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()
const quadrants = store.quadrants
const hideCompleted = ref(false)
const showAddFor = ref(null)
const editingTask = ref(null)
const showDeleteConfirm = ref(false)
const pendingDeleteTask = ref(null)
const form = reactive({ title: '', cycleType: 'once', cycleWeekDays: [] })
const weekDays = [
  { value: 1, label: '一' }, { value: 2, label: '二' }, { value: 3, label: '三' },
  { value: 4, label: '四' }, { value: 5, label: '五' }, { value: 6, label: '六' }, { value: 0, label: '日' }
]

function getTasks(qId) {
  const today = new Date().toISOString().split('T')[0]
  return store.tasks.filter(t => {
    if (t.quadrantId !== qId) return false
    if (hideCompleted.value && t.completedDates.includes(today)) return false
    return true
  })
}

function getQ(qId) { return quadrants.find(q => q.id === qId) }

function isCompleted(task) {
  return task.completedDates.includes(new Date().toISOString().split('T')[0])
}

function toggleTask(task) {
  const today = new Date()
  if (isCompleted(task)) store.uncompleteTask(task.id, today)
  else store.completeTask(task.id, today)
}

function saveAdd() {
  if (!form.title.trim()) return
  store.addTask({
    title: form.title.trim(),
    quadrantId: showAddFor.value,
    cycleType: form.cycleType,
    cycleValue: form.cycleType === 'weekly' ? form.cycleWeekDays : null
  })
  showAddFor.value = null
  Object.assign(form, { title: '', cycleType: 'once', cycleWeekDays: [] })
}

function openTask(task) { editingTask.value = { ...task } }

function saveEdit() {
  store.updateTask(editingTask.value.id, {
    title: editingTask.value.title,
    quadrantId: editingTask.value.quadrantId || null
  })
  editingTask.value = null
}

function confirmDelete() {
  pendingDeleteTask.value = editingTask.value
  showDeleteConfirm.value = true
}

function doDelete() {
  if (pendingDeleteTask.value) {
    store.deleteTask(pendingDeleteTask.value.id)
    editingTask.value = null
    showDeleteConfirm.value = false
    pendingDeleteTask.value = null
  }
}
</script>
