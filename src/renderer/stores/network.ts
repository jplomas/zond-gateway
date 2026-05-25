import { defineStore } from 'pinia'
import { ref } from 'vue'

export type NetworkType = 'mainnet' | 'testnet' | 'custom'

interface NetworkState {
  type: NetworkType
  endpoint: string
  isDebugMode?: boolean
}

const DEFAULT_LOCAL_ENDPOINT = 'http://127.0.0.1:8545'

const DEFAULT_ENDPOINTS: Record<Exclude<NetworkType, 'custom'>, string> = {
  mainnet: DEFAULT_LOCAL_ENDPOINT,
  testnet: DEFAULT_LOCAL_ENDPOINT,
}

export const useNetworkStore = defineStore('network', () => {
  const networkType = ref<NetworkType>('testnet')
  const customEndpoint = ref(DEFAULT_LOCAL_ENDPOINT)
  const isDebugMode = ref(false)
  const lastNetworkCheck = ref(0)

  // Load network settings from localStorage
  const loadNetworkSettings = () => {
    const savedSettings = localStorage.getItem('qrl-network-settings')
    if (savedSettings) {
      try {
        const settings = JSON.parse(savedSettings) as NetworkState & {
          lastNetworkCheck?: number
        }
        networkType.value = settings.type
        customEndpoint.value = settings.endpoint
        isDebugMode.value = settings.isDebugMode ?? false
        lastNetworkCheck.value = settings.lastNetworkCheck ?? 0
      } catch (e) {
        console.error('Failed to parse saved network settings:', e)
        networkType.value = 'testnet'
        customEndpoint.value = DEFAULT_LOCAL_ENDPOINT
        isDebugMode.value = false
        lastNetworkCheck.value = 0
      }
    }
  }

  // Save network settings to localStorage and userData
  const saveNetworkSettings = () => {
    const settings = {
      type: networkType.value,
      endpoint: customEndpoint.value,
      isDebugMode: isDebugMode.value,
      lastNetworkCheck: lastNetworkCheck.value,
    }
    localStorage.setItem('qrl-network-settings', JSON.stringify(settings))
    // Save to userData via IPC for main process CSP
    if (window?.electron?.ipcRenderer?.invoke) {
      window.electron.ipcRenderer.invoke('save-network-settings', settings)
    }
  }

  // Set network type
  const setNetworkType = (type: NetworkType) => {
    networkType.value = type
    saveNetworkSettings()
  }

  // Set custom endpoint
  const setCustomEndpoint = (endpoint: string) => {
    customEndpoint.value = endpoint
    saveNetworkSettings()
    // Notify Electron main process to update CSP
    if (window?.electron?.ipcRenderer?.send) {
      window.electron.ipcRenderer.send('update-csp-endpoint', endpoint)
    }
  }

  // Toggle debug mode
  const toggleDebugMode = () => {
    isDebugMode.value = !isDebugMode.value
    console.log(`🐛 Debug mode ${isDebugMode.value ? 'enabled' : 'disabled'}`)
    saveNetworkSettings()
  }

  const stripTrailingSlash = (url: string) => url.replace(/\/+$/, '')

  // Get current JSON-RPC URL based on network type
  const getApiUrl = () => {
    if (networkType.value === 'custom') {
      return stripTrailingSlash(customEndpoint.value)
    }
    return stripTrailingSlash(DEFAULT_ENDPOINTS[networkType.value])
  }

  // Get current endpoint based on network type
  const getCurrentEndpoint = () => {
    switch (networkType.value) {
      case 'mainnet':
        return 'mainnet.theqrl.org'
      case 'testnet':
        return 'testnet.theqrl.org'
      case 'custom':
        return customEndpoint.value
      default:
        return 'mainnet.theqrl.org'
    }
  }

  // Check if network check is needed
  const shouldCheckNetwork = (force = false) => {
    if (force) return true
    return Date.now() - lastNetworkCheck.value > 10 * 60 * 1000
  }

  // Update last network check timestamp
  const updateLastNetworkCheck = () => {
    lastNetworkCheck.value = Date.now()
    saveNetworkSettings()
  }

  // Initialize settings on store creation
  loadNetworkSettings()

  // Notify Electron main process of the current custom endpoint on startup
  if (window?.electron?.ipcRenderer?.send && customEndpoint.value) {
    window.electron.ipcRenderer.send(
      'update-csp-endpoint',
      customEndpoint.value
    )
  }

  return {
    networkType,
    customEndpoint,
    isDebugMode,
    loadNetworkSettings,
    saveNetworkSettings,
    setNetworkType,
    setCustomEndpoint,
    getCurrentEndpoint,
    toggleDebugMode,
    getApiUrl,
    lastNetworkCheck,
    shouldCheckNetwork,
    updateLastNetworkCheck,
  }
})
