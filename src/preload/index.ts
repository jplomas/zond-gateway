import { contextBridge, ipcRenderer } from 'electron'
import type { ZondBridge } from 'shared/bridge'

declare global {
  interface Window {
    zond?: ZondBridge
  }
}

// One named function per operation. Channel names never leave this file, and
// listeners receive plain values, never the IPC event object.
const bridge: ZondBridge = {
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  cameraAccessStatus: () => ipcRenderer.invoke('camera-access-status'),
  rpcCall: (url, method, params) => ipcRenderer.invoke('rpc-call', { url, method, params }),
  rpcTest: url => ipcRenderer.invoke('rpc-test', { url }),
  setRpcEndpoint: endpoint => ipcRenderer.invoke('set-rpc-endpoint', endpoint),
  biometric: {
    status: () => ipcRenderer.invoke('biometric-available'),
    enable: password => ipcRenderer.invoke('biometric-setup', { password }),
    unlock: () => ipcRenderer.invoke('biometric-unlock'),
    clear: () => ipcRenderer.invoke('biometric-clear'),
  },
  onThemeToggle: listener => {
    ipcRenderer.on('theme-toggle', () => listener())
  },
  onRouteChange: listener => {
    ipcRenderer.on('route-change', (_event, data: { name?: unknown }) => {
      if (typeof data?.name === 'string') listener(data.name)
    })
  },
}

contextBridge.exposeInMainWorld('zond', bridge)
