// Wait for Vite dev server to be ready before launching Electron
import http from 'http'

const MAX_WAIT = 30000
const INTERVAL = 500
let waited = 0

function checkVite() {
  const req = http.get('http://localhost:5173', (res) => {
    if (res.statusCode === 200) {
      console.log('Vite ready, launching Electron...')
      const { spawn } = require('child_process')
      spawn('electron', ['.'], { stdio: 'inherit', shell: true })
      process.exit(0)
    }
  })
  req.on('error', () => {
    waited += INTERVAL
    if (waited < MAX_WAIT) {
      setTimeout(checkVite, INTERVAL)
    } else {
      console.error('Vite did not start in time')
      process.exit(1)
    }
  })
}

checkVite()
