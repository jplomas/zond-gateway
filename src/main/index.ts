import { app, BrowserWindow, ipcMain, session } from 'electron'
import { join } from 'node:path'
import { version } from '../../package.json'

function createWindow() {
  // Set up CSP
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          `default-src 'self';
           script-src 'self' 'unsafe-eval' 'unsafe-inline';
           style-src 'self' 'unsafe-inline';
           img-src 'self' data: blob:;
           font-src 'self';
           media-src 'none';
           child-src 'none';
           object-src 'none';
           form-action 'none';
           base-uri 'none';
           connect-src 'self' data: blob:;
           worker-src 'self' blob:;
           frame-src 'none';
           frame-ancestors 'none'`,
        ],
      },
    })
  })

  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: process.env.NODE_ENV === 'development',
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      preload: join(__dirname, '../preload/index.js'),
    },
  })

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow.destroy()
  })
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// Handle app version request
ipcMain.handle('get-app-version', () => {
  return version
})
