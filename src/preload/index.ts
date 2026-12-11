import { contextBridge, ipcRenderer, app } from 'electron'

declare global {
  interface Window {
    App: typeof API
    electron: {
      ipcRenderer: typeof ipcRenderer
      app: typeof app
    }
  }
}

const API = {
  sayHelloFromBridge: () => console.log('\nHello from bridgeAPI! 👋\n\n'),
  username: process.env.USER,
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
}

contextBridge.exposeInMainWorld('App', API)

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electron', {
  ipcRenderer: {
    on: (channel: string, func: (...args: unknown[]) => void) => {
      // Pass through all arguments including event data
      ipcRenderer.on(channel, (event, ...args) => func(event, ...args))
    },
    send: (channel: string, ...args: unknown[]) => {
      ipcRenderer.send(channel, ...args)
    },
    invoke: (channel: string, ...args: unknown[]) => {
      return ipcRenderer.invoke(channel, ...args)
    },
  },
  app,
})
