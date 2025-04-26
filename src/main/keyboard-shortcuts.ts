// This file is kept for future keyboard shortcut implementations
import { app, globalShortcut, BrowserWindow } from 'electron'

export function registerKeyboardShortcuts() {
  // Navigation shortcuts
  const shortcuts = {
    'CommandOrControl+T': 'send',
    'CommandOrControl+S': 'send',
    'CommandOrControl+.': 'settings',
    'CommandOrControl+H': 'history',
    'CommandOrControl+W': 'wallets',
    'CommandOrControl+I': 'import-wallet',
    'CommandOrControl+N': 'new-wallet',
    'CommandOrControl+M': 'theme-toggle',
  }

  // Register each shortcut
  for (const [shortcut, route] of Object.entries(shortcuts)) {
    const success = globalShortcut.register(shortcut, () => {
      console.log(`Shortcut pressed: ${shortcut} -> ${route}`)
      const mainWindow = BrowserWindow.getAllWindows()[0]
      if (mainWindow) {
        if (route === 'theme-toggle') {
          mainWindow.webContents.send('theme-toggle')
        } else {
          console.log('Navigating to route:', route)
          mainWindow.webContents.executeJavaScript(`
            window.__router__.push({ name: '${route}' })
          `)
        }
      }
    })

    if (!success) {
      console.error(`Failed to register shortcut: ${shortcut}`)
    }
  }

  // Register F12 for dev tools in development mode
  if (process.env.NODE_ENV === 'development') {
    const success = globalShortcut.register('F12', () => {
      const mainWindow = BrowserWindow.getAllWindows()[0]
      if (mainWindow) {
        mainWindow.webContents.toggleDevTools()
      }
    })

    if (!success) {
      console.error('Failed to register F12 shortcut for dev tools')
    }
  }
}

export function unregisterKeyboardShortcuts() {
  globalShortcut.unregisterAll()
}
