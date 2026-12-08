import type { MenuItemConstructorOptions } from 'electron'
import { app, BrowserWindow, ipcMain, session, Menu, systemPreferences } from 'electron'
import { join } from 'node:path'
import { version } from '../../package.json'
import {
  registerKeyboardShortcuts,
  unregisterKeyboardShortcuts,
} from './keyboard-shortcuts'
import { setupIpcHandlers } from './ipc'
import { registerBiometricHandlers } from './biometric'
import { readFileSync, existsSync } from 'node:fs'
import { TESTNET_RPC } from 'shared/constants'

let currentCustomEndpoint = ''

function loadCustomEndpointFromSettings() {
  try {
    const settingsPath = join(
      app.getPath('userData'),
      'qrl-network-settings.json'
    )
    console.log('Reading settings from:', settingsPath)
    if (existsSync(settingsPath)) {
      const settings = JSON.parse(readFileSync(settingsPath, 'utf-8'))
      if (settings.endpoint) {
        currentCustomEndpoint = settings.endpoint
        console.log('Loaded custom endpoint:', currentCustomEndpoint)
      }
    }
  } catch (e) {
    console.error('Failed to load custom endpoint from settings:', e)
  }
}

// Listen for updates from renderer
ipcMain.on('update-csp-endpoint', (event, endpoint) => {
  currentCustomEndpoint = endpoint
})

// JSON-RPC proxy from renderer (bypasses browser CORS in Electron)
const ALLOWED_RPC_ORIGINS = new Set<string>([
  'http://127.0.0.1:8545',
  'http://localhost:8545',
  new URL(TESTNET_RPC).origin,
])

// Connectivity probe for an arbitrary (unsaved) custom endpoint. Restricted
// to qrl_chainId so a renderer can't use this path to exfiltrate to an
// arbitrary host beyond a tiny chain-id integer.
ipcMain.handle('rpc-test', async (_event, payload: { url: string; timeoutMs?: number }) => {
  if (!payload?.url || typeof payload.url !== 'string') {
    throw new Error('rpc-test: url is required')
  }
  let parsed: URL
  try {
    parsed = new URL(payload.url)
  } catch {
    throw new Error('rpc-test: invalid URL')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('rpc-test: only http(s) URLs are supported')
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), payload.timeoutMs ?? 5000)
  try {
    const res = await fetch(payload.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'qrl_chainId', params: [] }),
      signal: controller.signal,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
})

ipcMain.handle('rpc-call', async (_event, payload: { url: string; method: string; params: unknown[]; timeoutMs?: number }) => {
  if (!payload?.url || typeof payload.url !== 'string') {
    throw new Error('rpc-call: url is required')
  }
  if (!payload.method || typeof payload.method !== 'string') {
    throw new Error('rpc-call: method is required')
  }
  let origin: string
  try {
    origin = new URL(payload.url).origin
  } catch {
    throw new Error('rpc-call: invalid URL')
  }
  let customOrigin: string | null = null
  if (currentCustomEndpoint) {
    try {
      customOrigin = new URL(currentCustomEndpoint).origin
    } catch {
      customOrigin = null
    }
  }
  if (!ALLOWED_RPC_ORIGINS.has(origin) && origin !== customOrigin) {
    throw new Error(`rpc-call: origin not allowed: ${origin}`)
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), payload.timeoutMs ?? 15000)
  try {
    const res = await fetch(payload.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: payload.method, params: payload.params ?? [] }),
      signal: controller.signal,
    })
    // Some gateways send a JSON-RPC error body with a non-2xx status
    // (e.g. 403 "Method not allowed"); pass it through so the caller sees the RPC error.
    const body = await res.json().catch(() => null)
    if (body && typeof body === 'object' && ('result' in body || 'error' in body)) return body
    throw new Error(`HTTP ${res.status}`)
  } finally {
    clearTimeout(timer)
  }
})

function createWindow() {
  // Set up CSP
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    let csp = `default-src 'self';
       script-src 'self' 'unsafe-eval' 'unsafe-inline';
       style-src 'self' 'unsafe-inline';
       img-src 'self' data: blob:;
       font-src 'self' data:;
       media-src 'self' data: blob:;
       child-src 'none';
       object-src 'none';
       form-action 'none';
       base-uri 'none';
       connect-src 'self' data: blob: https://zeus-proxy.automated.theqrl.org http://127.0.0.1:8545 http://localhost:8545 ${new URL(TESTNET_RPC).origin}`
    if (currentCustomEndpoint) {
      try {
        const url = new URL(currentCustomEndpoint)
        csp += ` ${url.origin}`
      } catch (e) {
        csp += ` ${currentCustomEndpoint}`
      }
    }
    csp += `; worker-src 'self' blob:; frame-src 'none'; frame-ancestors 'none'`
    // console.log('Setting CSP:', csp)
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [csp],
      },
    })
  })

  // Preserve Electron's permissive default for the permissions the renderer
  // already relies on (clipboard copy, etc.). The only behavioural change is a
  // macOS camera prompt for airgap (offline phone) signing, which needs to scan
  // the signed transaction back from the phone.
  session.defaultSession.setPermissionRequestHandler(
    async (_webContents, permission, callback) => {
      if (permission === 'media' && process.platform === 'darwin') {
        try {
          await systemPreferences.askForMediaAccess('camera')
        } catch {
          // User can retry from the scanner; fall through and grant so the
          // renderer can surface any underlying failure.
        }
      }
      callback(true)
    }
  )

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
  loadCustomEndpointFromSettings()
  // Setup IPC handlers
  setupIpcHandlers()
  registerBiometricHandlers()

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

// OS-level camera permission status, so the QR scanner can show an actionable
// message when access is blocked. Supported on macOS and Windows; elsewhere we
// report 'unknown' and let the getUserMedia error speak for itself.
ipcMain.handle('camera-access-status', () => {
  try {
    return systemPreferences.getMediaAccessStatus('camera')
  } catch {
    return 'unknown'
  }
})

// Handle theme toggle
ipcMain.on('theme-toggle', () => {
  const mainWindow = BrowserWindow.getAllWindows()[0]
  if (mainWindow) {
    mainWindow.webContents.send('theme-toggle')
  }
})
