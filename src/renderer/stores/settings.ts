import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  ADDRESS_BOOK_GROUPINGS,
  ADDRESS_BOOK_SORTS,
  type AddressBookGrouping,
  type AddressBookSort,
} from '@/helpers/addressBook'

const DEFAULT_GROUPING: AddressBookGrouping = 'together'
const DEFAULT_SORT: AddressBookSort = 'name-asc'

export const useSettingsStore = defineStore('settings', () => {
  const showWalletQrCode = ref(true)
  const hasChosenNoPassword = ref(false)
  const biometricEnabled = ref(false)
  const addressBookGrouping = ref<AddressBookGrouping>(DEFAULT_GROUPING)
  const addressBookSort = ref<AddressBookSort>(DEFAULT_SORT)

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
      addressBookGrouping.value = ADDRESS_BOOK_GROUPINGS.includes(settings.addressBookGrouping)
        ? settings.addressBookGrouping
        : DEFAULT_GROUPING
      addressBookSort.value = ADDRESS_BOOK_SORTS.includes(settings.addressBookSort)
        ? settings.addressBookSort
        : DEFAULT_SORT
    } catch (e) {
      console.error('Failed to parse saved settings:', e)
      showWalletQrCode.value = true
      hasChosenNoPassword.value = false
      biometricEnabled.value = false
      addressBookGrouping.value = DEFAULT_GROUPING
      addressBookSort.value = DEFAULT_SORT
    }
  }

  const saveSettings = () => {
    localStorage.setItem(
      'qrl-settings',
      JSON.stringify({
        showWalletQrCode: showWalletQrCode.value,
        hasChosenNoPassword: hasChosenNoPassword.value,
        biometricEnabled: biometricEnabled.value,
        addressBookGrouping: addressBookGrouping.value,
        addressBookSort: addressBookSort.value,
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

  const setAddressBookGrouping = (value: AddressBookGrouping) => {
    addressBookGrouping.value = value
    saveSettings()
  }

  const setAddressBookSort = (value: AddressBookSort) => {
    addressBookSort.value = value
    saveSettings()
  }

  const clearAllData = () => {
    localStorage.removeItem('qrl-wallets')
    localStorage.removeItem('qrl-settings')
    showWalletQrCode.value = true
    hasChosenNoPassword.value = false
    biometricEnabled.value = false
    addressBookGrouping.value = DEFAULT_GROUPING
    addressBookSort.value = DEFAULT_SORT
  }

  loadSettings()

  return {
    showWalletQrCode,
    hasChosenNoPassword,
    biometricEnabled,
    addressBookGrouping,
    addressBookSort,
    loadSettings,
    saveSettings,
    toggleWalletQrCode,
    setNoPasswordChoice,
    setBiometricEnabled,
    setAddressBookGrouping,
    setAddressBookSort,
    clearAllData,
  }
})
