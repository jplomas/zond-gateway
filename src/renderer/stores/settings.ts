import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useSettingsStore = defineStore('settings', () => {
  const showWalletQrCode = ref(true)
  const hasChosenNoPassword = ref(false)
  const biometricEnabled = ref(false)

  const loadSettings = () => {
    const saved = localStorage.getItem('qrl-settings')
    if (!saved) {
      saveSettings()
      return
    }
    try {
      const settings = JSON.parse(saved)
      showWalletQrCode.value = settings.showWalletQrCode ?? true
      hasChosenNoPassword.value = settings.hasChosenNoPassword ?? false
      biometricEnabled.value = settings.biometricEnabled ?? false
    } catch (e) {
      console.error('Failed to parse saved settings:', e)
      showWalletQrCode.value = true
      hasChosenNoPassword.value = false
      biometricEnabled.value = false
    }
  }

  const saveSettings = () => {
    localStorage.setItem(
      'qrl-settings',
      JSON.stringify({
        showWalletQrCode: showWalletQrCode.value,
        hasChosenNoPassword: hasChosenNoPassword.value,
        biometricEnabled: biometricEnabled.value,
      })
    )
  }

  const toggleWalletQrCode = () => {
    showWalletQrCode.value = !showWalletQrCode.value
    saveSettings()
  }

  const setNoPasswordChoice = (value: boolean) => {
    hasChosenNoPassword.value = value
    saveSettings()
  }

  const setBiometricEnabled = (value: boolean) => {
    biometricEnabled.value = value
    saveSettings()
  }

  const clearAllData = () => {
    localStorage.removeItem('qrl-wallets')
    localStorage.removeItem('qrl-settings')
    showWalletQrCode.value = true
    hasChosenNoPassword.value = false
    biometricEnabled.value = false
  }

  loadSettings()

  return {
    showWalletQrCode,
    hasChosenNoPassword,
    biometricEnabled,
    loadSettings,
    saveSettings,
    toggleWalletQrCode,
    setNoPasswordChoice,
    setBiometricEnabled,
    clearAllData,
  }
})
