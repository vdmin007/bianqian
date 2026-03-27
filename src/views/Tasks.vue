<template>
  <div style="display:flex;flex-direction:column;height:100%;">
    <div class="page-header">
      <div class="page-title">📝 任务列表</div>
      <button class="btn btn-primary" @click="openAdd">+ 新建任务</button>
    </div>
    <div class="page-body" style="flex:1;overflow-y:auto;padding:24px 32px;">
      <!-- 搜索 & 筛选 -->
      <div style="display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap;align-items:center;">
        <input v-model="search" class="input" placeholder="🔍 搜索任务..." style="max-width:280px;" />
        <select v-model="filterCat" class="select">
          <option value="">全部分类</option>
          <option v-for="c in store.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <select v-model="filterQ" class="select">
          <option value="">全部象限</option>
          <option v-for="q in store.quadrants" :key="q.id" :value="q.id">{{ q.name }}</option>
        </select>
        <select v-model="filterCycle" class="select">
          <option value="">全部周期</option>
          <option v-for="(v, k) in store.cycleTypes" :key="k" :value="k">{{ v.icon }} {{ v.label }}</option>
        </select>
        <select v-model="filterStatus" class="select">
          <option value="active">进行中</option>
          <option value="completed">已完成</option>
          <option value="all">全部</option>
        </select>
        <button class="btn btn-ghost" style="font-size:12px;" @click="hideCompleted = !hideCompleted">
          {{ hideCompleted ? '👁️ 显示已完成' : '🙈 隐藏已完成' }}
        </button>
      </div>

      <!-- 分类管理 -->
      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
          <div class="card-title" style="margin:0;">📂 分类管理</div>
          <button class="btn btn-ghost" style="font-size:12px;" @click="showCatModal = true">+ 新增分类</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <div
            v-for="c in store.categories"
            :key="c.id"
            style="display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:8px;border:1.5px solid var(--border);cursor:pointer;"
            :style="{ borderColor: filterCat === c.id ? c.color : 'var(--border)' }"
            @click="filterCat = filterCat === c.id ? '' : c.id"
          >
            <span class="cat-dot" :style="{ background: c.color }"></span>
            <span style="font-size:13px;">{{ c.name }}</span>
            <span style="font-size:11px;color:var(--text-secondary);">{{ getCatCount(c.id) }}</span>
            <span style="cursor:pointer;font-size:11px;color:var(--text-secondary);" @click.stop="editCat(c)">✏️</span>
            <span style="cursor:pointer;font-size:11px;color:#FF3B30;" @click.stop="deleteCat(c)">🗑️</span>
          </div>
        </div>
      </div>

      <!-- 任务列表 -->
      <div v-if="filteredTasks.length === 0" class="empty-state">
        <div class="icon">📋</div>
        <div class="text">暂无任务，点击上方「新建任务」添加</div>
      </div>
      <div v-for="task in filteredTasks" :key="task.id" class="card" style="cursor:pointer;" @click="openEdit(task)">
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="task-check" :class="{ checked: isCompleted(task) }" @click.stop="toggle(task)">
            <span v-if="isCompleted(task)">✓</span>
          </div>
          <div style="flex:1;">
            <div style="font-size:15px;font-weight:600;" :style="{ textDecoration: isCompleted(task) ? 'line-through' : '' }">
              {{ task.title }}
            </div>
            <div v-if="task.note" style="font-size:12px;color:var(--text-secondary);margin-top:4px;">{{ task.note }}</div>
            <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">
              <span v-if="getCat(task)" class="tag tag-category">
                <span class="cat-dot" :style="{ background: getCat(task).color }"></span>
                {{ getCat(task).name }}
              </span>
              <span v-if="task.cycleType !== 'once'" class="tag tag-cycle">{{ store.getCycleLabel(task) }}</span>
              <span v-if="getQ(task)" class="tag" :style="{ background: getQ(task)?.color + '22', color: getQ(task)?.color }">
                {{ getQ(task)?.name }}
              </span>
              <span v-if="task.dueDate" class="tag" style="background:rgba(255,59,48,0.1);color:#FF3B30;">
                📅 {{ task.dueDate }}
              </span>
            </div>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);">
            {{ new Date(task.createdAt).toLocaleDateString('zh-CN') }}
          </div>
        </div>
      </div>
    </div>

    <!-- 分类管理模态框 -->
    <div v-if="showCatModal" class="modal-overlay" @click.self="showCatModal = false">
      <div class="modal" style="width:360px;">
        <div class="modal-title">{{ editingCat ? '编辑分类' : '新增分类' }}</div>
        <div class="form-group">
          <label class="form-label">分类名称</label>
          <input v-model="catForm.name" class="input" placeholder="分类名称..." />
        </div>
        <div class="form-group">
          <label class="form-label">颜色</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <div
              v-for="c in catColors"
              :key="c"
              :style="{
                width:28, height:28, borderRadius:'50%', background:c,
                cursor:'pointer', border: catForm.color === c ? '3px solid #333' : '2px solid transparent',
                boxSizing:'border-box'
              }"
              @click="catForm.color = c"
            ></div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" @click="showCatModal = false">取消</button>
          <button class="btn btn-primary" @click="saveCat" :disabled="!catForm.name.trim()">保存</button>
        </div>
      </div>
    </div>

    <!-- 删除分类模态框 -->
    <div v-if="deletingCat" class="modal-overlay" @click.self="deletingCat = null">
      <div class="modal">
        <div class="modal-title">⚠️ 删除分类「{{ deletingCat.name }}」</div>
        <div style="font-size:14px;color:var(--text-secondary);margin-bottom:16px;">
          该分类下有 {{ getCatCount(deletingCat.id) }} 个待办，请选择处理方式：
        </div>
        <div class="delete-mode-options">
          <div class="delete-option" :class="{ selected: delMode === 'move' }" @click="delMode = 'move'">
            <input type="radio" :checked="delMode === 'move'" />
            <div>
              <div style="font-weight:600;">转移至其他分类</div>
              <div style="font-size:12px;color:var(--text-secondary);">将待办移动到选中的分类</div>
              <select v-if="delMode === 'move'" v-model="delTarget" class="select" style="margin-top:8px;">
                <option value="">选择目标分类...</option>
                <option v-for="c in otherCats" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
          </div>
          <div class="delete-option" :class="{ selected: delMode === 'new' }" @click="delMode = 'new'">
            <input type="radio" :checked="delMode === 'new'" />
            <div>
              <div style="font-weight:600;">转移至新建分类</div>
              <div style="font-size:12px;color:var(--text-secondary);">创建一个新分类，原待办转移过去</div>
            </div>
          </div>
          <div class="delete-option" :class="{ selected: delMode === 'delete' }" @click="delMode = 'delete'">
            <input type="radio" :checked="delMode === 'delete'" />
            <div>
              <div style="font-weight:600;color:#FF3B30;">全部删除</div>
              <div style="font-size:12px;color:var(--text-secondary);">该分类及所有待办一并删除，不可恢复</div>
            </div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" @click="deletingCat = null">取消</button>
          <button class="btn btn-danger" @click="doDeleteCat" :disabled="delMode === 'move' && !delTarget">确认删除</button>
        </div>
      </div>
    </div>

    <!-- 任务编辑模态框 -->
    <div v-if="editingTask" class="modal-overlay" @click.self="editingTask = null">
      <div class="modal">
        <div class="modal-title">编辑任务</div>
        <div class="form-group">
          <label class="form-label">标题 *</label>
          <input v-model="editingTask.title" class="input" />
        </div>
        <div class="form-group">
          <label class="form-label">备注</label>
          <input v-model="editingTask.note" class="input" />
        </div>
        <div class="form-row">
          <div class="form-group" style="flex:1;">
            <label class="form-label">分类</label>
            <select v-model="editingTask.categoryId" class="select" style="width:100%;">
              <option value="">无分类</option>
              <option v-for="c in store.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </div>
          <div class="form-group" style="flex:1;">
            <label class="form-label">四象限</label>
            <select v-model="editingTask.quadrantId" class="select" style="width:100%;">
              <option value="">无象限</option>
              <option v-for="q in store.quadrants" :key="q.id" :value="q.id">{{ q.name }}</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">周期</label>
          <select v-model="editingTask.cycleType" class="select" style="width:100%;">
            <option v-for="(v, k) in store.cycleTypes" :key="k" :value="k">{{ v.icon }} {{ v.label }}</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">截止日期</label>
          <input type="date" v-model="editingTask.dueDate" class="input" style="width:180px;" />
        </div>
        <div class="modal-actions">
          <button class="btn btn-danger" @click="confirmDeleteTask">删除</button>
          <div style="flex:1"></div>
          <button class="btn btn-ghost" @click="editingTask = null">取消</button>
          <button class="btn btn-primary" @click="doSaveTask">保存</button>
        </div>
      </div>
    </div>

    <!-- 自定义确认删除弹窗 -->
    <div v-if="showDeleteConfirm" class="modal-overlay">
      <div class="modal" style="max-width:320px;text-align:center;">
        <div style="font-size:32px;margin-bottom:12px;">🗑️</div>
        <div class="modal-title" style="margin-bottom:8px;">确认删除</div>
        <div style="font-size:14px;color:var(--text-secondary);margin-bottom:24px;">
          删除「{{ pendingDeleteId ? (store.tasks.find(t=>t.id===pendingDeleteId)?.title || '该任务') : '' }}」？<br>此操作不可恢复。
        </div>
        <div class="modal-actions" style="justify-content:center;gap:12px;">
          <button class="btn btn-ghost" @click="showDeleteConfirm = false">取消</button>
          <button class="btn btn-danger" @click="doDeleteTask">确认删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()
const search = ref('')
const filterCat = ref('')
const filterQ = ref('')
const filterCycle = ref('')
const filterStatus = ref('active')
const hideCompleted = ref(false)
const showCatModal = ref(false)
const editingCat = ref(null)
const deletingCat = ref(null)
const delMode = ref('move')
const delTarget = ref('')
const editingTask = ref(null)
const showDeleteConfirm = ref(false)
const pendingDeleteId = ref(null)

const catForm = reactive({ name: '', color: '#34C759' })
const catColors = ['#34C759', '#007AFF', '#AF52DE', '#FF9500', '#FF3B30', '#5856D6', '#FF2D55', '#A2845E', '#8E8E93', '#30B0C7']

const otherCats = computed(() => store.categories.filter(c => c.id !== deletingCat.value?.id))

const filteredTasks = computed(() => {
  const today = new Date().toISOString().split('T')[0]
  return store.tasks.filter(t => {
    if (search.value && !t.title.includes(search.value)) return false
    if (filterCat.value && t.categoryId !== filterCat.value) return false
    if (filterQ.value && t.quadrantId !== filterQ.value) return false
    if (filterCycle.value && t.cycleType !== filterCycle.value) return false
    const completed = t.completedDates.includes(today)
    if (filterStatus.value === 'active' && completed) return false
    if (filterStatus.value === 'completed' && !completed) return false
    return true
  })
})

function getCat(task) { return store.categories.find(c => c.id === task.categoryId) || null }
function getQ(task) { return store.quadrants.find(q => q.id === task.quadrantId) || null }
function getCatCount(catId) { return store.tasks.filter(t => t.categoryId === catId).length }
function isCompleted(task) { return task.completedDates.includes(new Date().toISOString().split('T')[0]) }

function toggle(task) {
  const today = new Date()
  if (isCompleted(task)) store.uncompleteTask(task.id, today)
  else store.completeTask(task.id, today)
}

function editCat(c) {
  editingCat.value = c
  catForm.name = c.name
  catForm.color = c.color
  showCatModal.value = true
}

function deleteCat(c) {
  deletingCat.value = c
  delMode.value = 'move'
  delTarget.value = ''
}

function saveCat() {
  if (!catForm.name.trim()) return
  if (editingCat.value) {
    store.updateCategory(editingCat.value.id, { name: catForm.name, color: catForm.color })
  } else {
    store.addCategory(catForm.name.trim(), catForm.color)
  }
  showCatModal.value = false
  editingCat.value = null
}

function doDeleteCat() {
  store.deleteCategory(deletingCat.value.id, delMode.value, delTarget.value || null)
  deletingCat.value = null
}

function openAdd() {
  editingTask.value = { title: '', note: '', categoryId: '', quadrantId: '', cycleType: 'once', dueDate: '' }
}

function openEdit(task) {
  editingTask.value = { ...task }
}

function doSaveTask() {
  if (!editingTask.value.title.trim()) return
  const data = {
    title: editingTask.value.title,
    note: editingTask.value.note,
    categoryId: editingTask.value.categoryId || null,
    quadrantId: editingTask.value.quadrantId || null,
    cycleType: editingTask.value.cycleType,
    dueDate: editingTask.value.dueDate || null
  }
  store.updateTask(editingTask.value.id, data)
  editingTask.value = null
}

function confirmDeleteTask() {
  pendingDeleteId.value = editingTask.value?.id
  showDeleteConfirm.value = true
}

function doDeleteTask() {
  if (pendingDeleteId.value) {
    store.deleteTask(pendingDeleteId.value)
    editingTask.value = null
    showDeleteConfirm.value = false
    pendingDeleteId.value = null
  }
}
</script>
