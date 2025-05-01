import { defineStore } from 'pinia'
import { ref } from 'vue'

export type NetworkType = 'mainnet' | 'testnet' | 'custom'

interface NetworkState {
  type: NetworkType
  endpoint: string
  isDebugMode?: boolean
}

export const useNetworkStore = defineStore('network', () => {
  const networkType = ref<NetworkType>('mainnet')
  const customEndpoint = ref('127.0.0.1')
  const isDebugMode = ref(false)
  const debugApiUrl = ref('https://fake-api.example.com') // This will be replaced by the real fake API when needed

  // Load network settings from localStorage
  const loadNetworkSettings = () => {
    const savedSettings = localStorage.getItem('qrl-network-settings')
    if (savedSettings) {
      try {
        const settings = JSON.parse(savedSettings) as NetworkState
        networkType.value = settings.type
        customEndpoint.value = settings.endpoint
        isDebugMode.value = settings.isDebugMode ?? false
      } catch (e) {
        console.error('Failed to parse saved network settings:', e)
        // Reset to defaults if parsing fails
        networkType.value = 'mainnet'
        customEndpoint.value = '127.0.0.1'
        isDebugMode.value = false
      }
    }
  }

  // Save network settings to localStorage
  const saveNetworkSettings = () => {
    localStorage.setItem(
      'qrl-network-settings',
      JSON.stringify({
        type: networkType.value,
        endpoint: customEndpoint.value,
        isDebugMode: isDebugMode.value,
      })
    )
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
  }

  // Toggle debug mode
  const toggleDebugMode = () => {
    isDebugMode.value = !isDebugMode.value
    console.log(`🐛 Debug mode ${isDebugMode.value ? 'enabled' : 'disabled'}`)
    saveNetworkSettings()
  }

  // Get current API URL based on network type and debug mode
  const getApiUrl = () => {
    if (isDebugMode.value) {
      return debugApiUrl.value
    }
    return import.meta.env.VITE_API_URL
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

  // Initialize settings on store creation
  loadNetworkSettings()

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
  }
})
