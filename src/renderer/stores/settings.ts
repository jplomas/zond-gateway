import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useSettingsStore = defineStore('settings', () => {
  const showColoredWalletIds = ref(false)
  const showWalletQrCode = ref(true)

  // Load settings from localStorage
  const loadSettings = () => {
    const savedSettings = localStorage.getItem('qrl-settings')
    if (savedSettings) {
      try {
        const settings = JSON.parse(savedSettings)
        showColoredWalletIds.value = settings.showColoredWalletIds ?? false
        showWalletQrCode.value = settings.showWalletQrCode ?? true // Default to true if not set
      } catch (e) {
        console.error('Failed to parse saved settings:', e)
        // Reset to defaults if parsing fails
        showColoredWalletIds.value = false
        showWalletQrCode.value = true
      }
    } else {
      // Initialize with defaults if no settings exist
      showColoredWalletIds.value = false
      showWalletQrCode.value = true
      saveSettings()
    }
  }

  // Save settings to localStorage
  const saveSettings = () => {
    localStorage.setItem(
      'qrl-settings',
      JSON.stringify({
        showColoredWalletIds: showColoredWalletIds.value,
        showWalletQrCode: showWalletQrCode.value,
      })
    )
  }

  // Toggle colored wallet IDs
  const toggleColoredWalletIds = () => {
    showColoredWalletIds.value = !showColoredWalletIds.value
    saveSettings()
  }

  // Toggle wallet QR code
  const toggleWalletQrCode = () => {
    showWalletQrCode.value = !showWalletQrCode.value
    saveSettings()
  }

  // Initialize settings on store creation
  loadSettings()

  return {
    showColoredWalletIds,
    showWalletQrCode,
    loadSettings,
    saveSettings,
    toggleColoredWalletIds,
    toggleWalletQrCode,
  }
})
