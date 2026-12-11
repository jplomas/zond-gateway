import { ipcMain, BrowserWindow, app } from 'electron'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function setupIpcHandlers() {
  // Handle navigation events
  ipcMain.on('navigate', (event, route) => {
    console.log('IPC: Navigation event received:', route)
    const mainWindow = BrowserWindow.getAllWindows()[0]
    if (mainWindow) {
      mainWindow.webContents.send('navigate', route)
    }
  })

  // Handle theme toggle events
  ipcMain.on('theme-toggle', () => {
    console.log('IPC: Theme toggle event received')
    const mainWindow = BrowserWindow.getAllWindows()[0]
    if (mainWindow) {
      mainWindow.webContents.send('theme-toggle')
    }
  })

  // IPC handler to save network settings to userData
  ipcMain.handle('save-network-settings', (event, settings) => {
    try {
      const settingsPath = join(
        app.getPath('userData'),
        'qrl-network-settings.json'
      )
      writeFileSync(settingsPath, JSON.stringify(settings))
      return { success: true }
    } catch (e) {
      return {
        success: false,
        error: e instanceof Error ? e.message : String(e),
      }
    }
  })
}

// Helper function to send events to renderer
export function sendToRenderer(event: string, ...args: unknown[]) {
  console.log('IPC: Sending event to renderer:', event, args)
  const mainWindow = BrowserWindow.getAllWindows()[0]
  if (mainWindow) {
    if (args.length > 0) {
      mainWindow.webContents.send(event, ...args)
    } else {
      mainWindow.webContents.send(event)
    }
  }
}
