import { createRouter, createWebHashHistory } from 'vue-router'
import Today from '@/views/Today.vue'
import Quadrant from '@/views/Quadrant.vue'
import Tasks from '@/views/Tasks.vue'
import Pomodoro from '@/views/Pomodoro.vue'
import Calendar from '@/views/Calendar.vue'
import Settings from '@/views/Settings.vue'

const routes = [
  { path: '/', redirect: '/today' },
  { path: '/today', component: Today, name: 'today' },
  { path: '/quadrant', component: Quadrant, name: 'quadrant' },
  { path: '/tasks', component: Tasks, name: 'tasks' },
  { path: '/pomodoro', component: Pomodoro, name: 'pomodoro' },
  { path: '/calendar', component: Calendar, name: 'calendar' },
  { path: '/settings', component: Settings, name: 'settings' }
]

export default createRouter({
  history: createWebHashHistory(),
  routes
})
