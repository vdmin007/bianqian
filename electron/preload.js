const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  showNotification: (title, body) => ipcRenderer.invoke('show-notification', { title, body }),
  getAppPath: () => ipcRenderer.invoke('get-app-path'),
  onOpenPomodoro: (cb) => ipcRenderer.on('open-pomodoro', cb),
  onQuickAdd: (cb) => ipcRenderer.on('quick-add', cb)
})
