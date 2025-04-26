import { join } from 'node:path'
import { BrowserWindow } from 'electron'

import type { WindowProps } from 'shared/types'

export function createWindow({ id, ...settings }: WindowProps) {
  const window = new BrowserWindow(settings)

  if (process.env.NODE_ENV === 'development') {
    window.loadURL(`http://localhost:5173`)
  } else {
    window.loadFile(join(__dirname, '../renderer/index.html'))
  }

  window.on('closed', window.destroy)

  return window
}
