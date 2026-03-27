const { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, Notification } = require('electron')
const path = require('path')
const fs = require('fs')

const logPath = '/tmp/dailyclean.log'
function log(msg) { fs.appendFileSync(logPath, Date.now() + ' ' + msg + '\n') }

log('START - electron version: ' + process.versions.electron)

let mainWindow = null
let tray = null

process.on('uncaughtException', (e) => log('ERROR: ' + e.message))

function createWindow() {
  log('createWindow')
  try {
    mainWindow = new BrowserWindow({
      width: 1100, height: 750,
      minWidth: 800, minHeight: 600,
      frame: true,
      backgroundColor: '#F5F5F7',
      titleBarStyle: 'hiddenInset',
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, 'preload.js')
      }
    })
    log('BrowserWindow created')
    
    const filePath = path.join(__dirname, '../dist/index.html')
    log('Loading: ' + filePath + ' exists=' + fs.existsSync(filePath))
    mainWindow.loadFile(filePath)
    
    mainWindow.on('close', (e) => {
      if (process.platform === 'darwin') { e.preventDefault(); mainWindow.hide() }
    })
    mainWindow.webContents.on('did-finish-load', () => log('did-finish-load'))
    mainWindow.webContents.on('did-fail-load', (e, c, d) => log('FAIL: ' + c + ' ' + d))
  } catch(e) { log('CW ERR: ' + e.message) }
}

function createTray() {
  log('createTray')
  try {
    const size = 16, canvas = Buffer.alloc(size * size * 4)
    for (let i = 0; i < size * size; i++) {
      const x = i % size, y = Math.floor(i / size)
      const d = Math.sqrt((x-8)**2 + (y-8)**2)
      if (d <= 7) { canvas[i*4+1]=180; canvas[i*4+2]=240; canvas[i*4+3]=255 }
    }
    const icon = nativeImage.createFromBuffer(canvas, { width: size, height: size })
    tray = new Tray(icon)
    tray.setToolTip('日清 · DailyClean')
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: '📋 打开日清', click: () => { mainWindow.show(); mainWindow.focus() } },
      { label: '❌ 退出', click: () => app.quit() }
    ]))
    tray.on('click', () => { mainWindow.isVisible() ? mainWindow.hide() : (mainWindow.show(), mainWindow.focus()) })
    log('Tray created')
  } catch(e) { log('Tray ERR: ' + e.message) }
}

app.whenReady().then(() => {
  log('whenReady')
  createWindow()
  createTray()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})

app.on('window-all-closed', () => {
  log('window-all-closed')
  if (process.platform !== 'darwin') app.quit()
})

ipcMain.handle('show-notification', (e, { title, body }) => {
  if (Notification.isSupported()) new Notification({ title, body }).show()
})

log('main script end')
