import { ipcMain, BrowserWindow } from 'electron'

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
}

// Helper function to send events to renderer
export function sendToRenderer(event: string, ...args: any[]) {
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
