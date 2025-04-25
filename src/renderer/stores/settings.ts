import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useSettingsStore = defineStore('settings', () => {
  const showColoredWalletIds = ref(false)
  const showWalletQrCode = ref(true)
  const hasChosenNoPassword = ref(false)

  // Load settings from localStorage
  const loadSettings = () => {
    const savedSettings = localStorage.getItem('qrl-settings')
    if (savedSettings) {
      try {
        const settings = JSON.parse(savedSettings)
        showColoredWalletIds.value = settings.showColoredWalletIds ?? false
        showWalletQrCode.value = settings.showWalletQrCode ?? true // Default to true if not set
        hasChosenNoPassword.value = settings.hasChosenNoPassword ?? false
      } catch (e) {
        console.error('Failed to parse saved settings:', e)
        // Reset to defaults if parsing fails
        showColoredWalletIds.value = false
        showWalletQrCode.value = true
        hasChosenNoPassword.value = false
      }
    } else {
      // Initialize with defaults if no settings exist
      showColoredWalletIds.value = false
      showWalletQrCode.value = true
      hasChosenNoPassword.value = false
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
        hasChosenNoPassword: hasChosenNoPassword.value,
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

  // Set the no password choice
  const setNoPasswordChoice = (value: boolean) => {
    hasChosenNoPassword.value = value
    saveSettings()
  }

  // Clear all stored data
  const clearAllData = () => {
    // Clear wallets
    localStorage.removeItem('qrl-wallets')
    // Clear settings
    localStorage.removeItem('qrl-settings')
    // Clear theme
    localStorage.removeItem('qrl-wallet-theme')
    // Reset store values
    showColoredWalletIds.value = false
    showWalletQrCode.value = true
    hasChosenNoPassword.value = false
  }

  // Initialize settings on store creation
  loadSettings()

  return {
    showColoredWalletIds,
    showWalletQrCode,
    hasChosenNoPassword,
    loadSettings,
    saveSettings,
    toggleColoredWalletIds,
    toggleWalletQrCode,
    setNoPasswordChoice,
    clearAllData,
  }
})
