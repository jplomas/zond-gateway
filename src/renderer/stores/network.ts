import { defineStore } from 'pinia'
import { ref } from 'vue'

export type NetworkType = 'mainnet' | 'testnet' | 'custom'

interface NetworkState {
  type: NetworkType
  endpoint: string
}

export const useNetworkStore = defineStore('network', () => {
  const networkType = ref<NetworkType>('mainnet')
  const customEndpoint = ref('127.0.0.1')

  // Load network settings from localStorage
  const loadNetworkSettings = () => {
    const savedSettings = localStorage.getItem('qrl-network-settings')
    if (savedSettings) {
      try {
        const settings = JSON.parse(savedSettings) as NetworkState
        networkType.value = settings.type
        customEndpoint.value = settings.endpoint
      } catch (e) {
        console.error('Failed to parse saved network settings:', e)
        // Reset to defaults if parsing fails
        networkType.value = 'mainnet'
        customEndpoint.value = '127.0.0.1'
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
    loadNetworkSettings,
    saveNetworkSettings,
    setNetworkType,
    setCustomEndpoint,
    getCurrentEndpoint,
  }
})
