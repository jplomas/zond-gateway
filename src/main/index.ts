import type { MenuItemConstructorOptions } from 'electron'
import { app, BrowserWindow, session, Menu, shell, systemPreferences } from 'electron'
import { join } from 'node:path'
import { version } from '../../package.json'
import { registerBiometricHandlers } from './biometric'
import { migrateLegacyUserData } from './migrate'
import { registerNftMedia } from './nftMedia'
import { loadSavedEndpoint, registerRpcHandlers } from './rpc'
import { APP_ENTRY, DEV_URL, handle, hardenSession, hardenWebContents, isDev } from './security'

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      webviewTag: false,
      preload: join(__dirname, '../preload/index.js'),
    },
  })

  if (isDev) {
    mainWindow.loadURL(DEV_URL)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(APP_ENTRY)
  }
}

function createMenu() {
  const isMac = process.platform === 'darwin'

  // Get main window function
  const getMainWindow = () => {
    const windows = BrowserWindow.getAllWindows()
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
      label: 'Edit',
      submenu: [
        { role: 'undo' as const },
        { role: 'redo' as const },
        { type: 'separator' as const },
        { role: 'cut' as const },
        { role: 'copy' as const },
        { role: 'paste' as const },
        ...(isMac
          ? [
              { role: 'pasteAndMatchStyle' as const },
              { role: 'delete' as const },
              { role: 'selectAll' as const },
            ]
          : [
              { role: 'delete' as const },
              { type: 'separator' as const },
              { role: 'selectAll' as const },
            ]),
      ],
    },
    {
      label: 'File',
      submenu: [
        {
          label: 'New Wallet',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            const mainWindow = getMainWindow()
            if (mainWindow) {
              mainWindow.webContents.send('route-change', {
                name: 'new-wallet',
              })
            }
          },
        },
        {
          label: 'Import Wallet',
          accelerator: 'CmdOrCtrl+I',
          click: () => {
            const mainWindow = getMainWindow()
            if (mainWindow) {
              mainWindow.webContents.send('route-change', {
                name: 'import-wallet',
              })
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
            const mainWindow = getMainWindow()
            if (mainWindow) {
              mainWindow.webContents.send('theme-toggle')
            }
          },
        },
        { type: 'separator' as const },
        ...(isDev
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
            const mainWindow = getMainWindow()
            if (mainWindow) {
              mainWindow.webContents.send('route-change', { name: 'history' })
            }
          },
        },
        {
          label: 'Wallets',
          accelerator: 'CmdOrCtrl+W',
          click: () => {
            const mainWindow = getMainWindow()
            if (mainWindow) {
              mainWindow.webContents.send('route-change', { name: 'wallets' })
            }
          },
        },
        {
          label: 'Send',
          accelerator: 'CmdOrCtrl+T',
          click: () => {
            const mainWindow = getMainWindow()
            if (mainWindow) {
              mainWindow.webContents.send('route-change', { name: 'send' })
            }
          },
        },
        {
          label: 'Settings',
          accelerator: 'CmdOrCtrl+.',
          click: () => {
            const mainWindow = getMainWindow()
            if (mainWindow) {
              mainWindow.webContents.send('route-change', { name: 'settings' })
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
            await shell.openExternal('https://theqrl.org')
          },
        },
      ],
    },
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

migrateLegacyUserData()

// Two instances would write the same local storage; keep one.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const mainWindow = BrowserWindow.getAllWindows()[0]
    if (!mainWindow) {
      // Running with every window closed (macOS): open one.
      if (app.isReady()) createWindow()
      return
    }
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })

  // Applies to every web contents this process ever creates.
  app.on('web-contents-created', (_event, contents) => hardenWebContents(contents))

  handle('get-app-version', () => version)

  // OS-level camera permission status, so the QR scanner can show an actionable
  // message when access is blocked. Supported on macOS and Windows; elsewhere we
  // report 'unknown' and let the getUserMedia error speak for itself.
  handle('camera-access-status', () => {
    try {
      return systemPreferences.getMediaAccessStatus('camera')
    } catch {
      return 'unknown'
    }
  })

  app.whenReady().then(() => {
    loadSavedEndpoint()
    registerRpcHandlers()
    registerNftMedia()
    registerBiometricHandlers()
    hardenSession(session.defaultSession)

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
}
