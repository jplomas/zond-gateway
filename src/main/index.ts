import {
  app,
  BrowserWindow,
  ipcMain,
  session,
  Menu,
  MenuItemConstructorOptions,
} from 'electron'
import { join } from 'node:path'
import { version } from '../../package.json'
import {
  registerKeyboardShortcuts,
  unregisterKeyboardShortcuts,
} from './keyboard-shortcuts'
import { setupIpcHandlers } from './ipc'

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
           media-src 'self' data: blob:;
           child-src 'none';
           object-src 'none';
           form-action 'none';
           base-uri 'none';
           connect-src 'self' data: blob: https://zeus-proxy.automated.theqrl.org;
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
      nodeIntegration: false,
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

function createMenu() {
  const isMac = process.platform === 'darwin'

  // Get main window function
  const getMainWindow = () => {
    const windows = BrowserWindow.getAllWindows()
    console.log('Available windows:', windows.length)
    if (windows.length > 0) {
      return windows[0]
    }
    return null
  }

  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' as const },
              { type: 'separator' as const },
              { role: 'services' as const },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'New Wallet',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            console.log('New Wallet menu item clicked')
            const mainWindow = getMainWindow()
            if (mainWindow) {
              console.log('Sending route-change event for new-wallet')
              mainWindow.webContents.send('route-change', {
                name: 'new-wallet',
              })
            } else {
              console.log('No main window found')
            }
          },
        },
        {
          label: 'Import Wallet',
          accelerator: 'CmdOrCtrl+I',
          click: () => {
            console.log('Import Wallet menu item clicked')
            const mainWindow = getMainWindow()
            if (mainWindow) {
              console.log('Sending route-change event for import-wallet')
              mainWindow.webContents.send('route-change', {
                name: 'import-wallet',
              })
            } else {
              console.log('No main window found')
            }
          },
        },
        { type: 'separator' as const },
        { role: 'quit' as const },
      ],
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Toggle Theme',
          accelerator: 'CmdOrCtrl+M',
          click: () => {
            console.log('Toggle Theme menu item clicked')
            const mainWindow = getMainWindow()
            if (mainWindow) {
              console.log('Sending theme-toggle event')
              mainWindow.webContents.send('theme-toggle')
            } else {
              console.log('No main window found')
            }
          },
        },
        { type: 'separator' as const },
        ...(process.env.NODE_ENV === 'development'
          ? [
              {
                label: 'Toggle Developer Tools',
                accelerator: 'CmdOrCtrl+D',
                click: () => {
                  const mainWindow = getMainWindow()
                  if (mainWindow) {
                    mainWindow.webContents.toggleDevTools()
                  }
                },
              },
              { type: 'separator' as const },
            ]
          : []),
        {
          label: 'History',
          accelerator: 'CmdOrCtrl+H',
          click: () => {
            console.log('History menu item clicked')
            const mainWindow = getMainWindow()
            if (mainWindow) {
              console.log('Sending route-change event for history')
              mainWindow.webContents.send('route-change', { name: 'history' })
            } else {
              console.log('No main window found')
            }
          },
        },
        {
          label: 'Wallets',
          accelerator: 'CmdOrCtrl+W',
          click: () => {
            console.log('Wallets menu item clicked')
            const mainWindow = getMainWindow()
            if (mainWindow) {
              console.log('Sending route-change event for wallets')
              mainWindow.webContents.send('route-change', { name: 'wallets' })
            } else {
              console.log('No main window found')
            }
          },
        },
        {
          label: 'Send',
          accelerator: 'CmdOrCtrl+T',
          click: () => {
            console.log('Send menu item clicked')
            const mainWindow = getMainWindow()
            if (mainWindow) {
              console.log('Sending route-change event for send')
              mainWindow.webContents.send('route-change', { name: 'send' })
            } else {
              console.log('No main window found')
            }
          },
        },
        {
          label: 'Settings',
          accelerator: 'CmdOrCtrl+.',
          click: () => {
            console.log('Settings menu item clicked')
            const mainWindow = getMainWindow()
            if (mainWindow) {
              console.log('Sending route-change event for settings')
              mainWindow.webContents.send('route-change', { name: 'settings' })
            } else {
              console.log('No main window found')
            }
          },
        },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' as const },
        { role: 'zoom' as const },
        ...(isMac
          ? [
              { type: 'separator' as const },
              { role: 'front' as const },
              { type: 'separator' as const },
              { role: 'window' as const },
            ]
          : [{ role: 'close' as const }]),
      ],
    },
    {
      role: 'help' as const,
      submenu: [
        {
          label: 'Learn More',
          click: async () => {
            const { shell } = require('electron')
            await shell.openExternal('https://theqrl.org')
          },
        },
      ],
    },
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

app.whenReady().then(() => {
  // Setup IPC handlers
  setupIpcHandlers()

  // Register keyboard shortcuts
  registerKeyboardShortcuts()

  createMenu()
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

app.on('will-quit', () => {
  // Unregister keyboard shortcuts
  unregisterKeyboardShortcuts()
})

// Handle app version request
ipcMain.handle('get-app-version', () => {
  return version
})

// Handle theme toggle
ipcMain.on('theme-toggle', () => {
  const mainWindow = BrowserWindow.getAllWindows()[0]
  if (mainWindow) {
    mainWindow.webContents.send('theme-toggle')
  }
})
