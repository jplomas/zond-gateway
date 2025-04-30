// This file is kept for future keyboard shortcut implementations
import { app, globalShortcut, BrowserWindow } from 'electron'

type ShortcutKey =
  | 'CommandOrControl+T'
  | 'CommandOrControl+S'
  | 'CommandOrControl+.'
  | 'CommandOrControl+H'
  | 'CommandOrControl+W'
  | 'CommandOrControl+I'
  | 'CommandOrControl+N'
  | 'CommandOrControl+M'

export function registerKeyboardShortcuts() {
  const mainWindow = BrowserWindow.getAllWindows()[0]
  if (!mainWindow) return

  // Navigation shortcuts
  const shortcuts: Record<ShortcutKey, string> = {
    'CommandOrControl+T': 'send',
    'CommandOrControl+S': 'send',
    'CommandOrControl+.': 'settings',
    'CommandOrControl+H': 'history',
    'CommandOrControl+W': 'wallets',
    'CommandOrControl+I': 'import-wallet',
    'CommandOrControl+N': 'new-wallet',
    'CommandOrControl+M': 'theme-toggle',
  }

  // Function to handle shortcut actions
  const handleShortcut = (route: string) => {
    if (route === 'theme-toggle') {
      mainWindow.webContents.send('theme-toggle')
    } else {
      mainWindow.webContents.executeJavaScript(`
        window.__router__.push({ name: '${route}' })
      `)
    }
  }

  // Register each shortcut
  for (const [shortcut, route] of Object.entries(shortcuts)) {
    const success = globalShortcut.register(shortcut, () => {
      // Only handle the shortcut if the window is focused
      if (mainWindow.isFocused()) {
        console.log(`Shortcut pressed: ${shortcut} -> ${route}`)
        handleShortcut(route)
      }
    })

    if (!success) {
      console.error(`Failed to register shortcut: ${shortcut}`)
    }
  }

  // Register F12 for dev tools in development mode
  if (process.env.NODE_ENV === 'development') {
    const success = globalShortcut.register('F12', () => {
      if (mainWindow.isFocused()) {
        mainWindow.webContents.toggleDevTools()
      }
    })

    if (!success) {
      console.error('Failed to register F12 shortcut for dev tools')
    }
  }

  // Unregister shortcuts when window loses focus
  mainWindow.on('blur', () => {
    for (const shortcut of Object.keys(shortcuts)) {
      globalShortcut.unregister(shortcut)
    }
    if (process.env.NODE_ENV === 'development') {
      globalShortcut.unregister('F12')
    }
  })

  // Re-register shortcuts when window gains focus
  mainWindow.on('focus', () => {
    for (const [shortcut, route] of Object.entries(shortcuts)) {
      const success = globalShortcut.register(shortcut, () => {
        console.log(`Shortcut pressed: ${shortcut} -> ${route}`)
        handleShortcut(route)
      })

      if (!success) {
        console.error(`Failed to register shortcut: ${shortcut}`)
      }
    }

    if (process.env.NODE_ENV === 'development') {
      const success = globalShortcut.register('F12', () => {
        mainWindow.webContents.toggleDevTools()
      })

      if (!success) {
        console.error('Failed to register F12 shortcut for dev tools')
      }
    }
  })
}

export function unregisterKeyboardShortcuts() {
  globalShortcut.unregisterAll()
}
