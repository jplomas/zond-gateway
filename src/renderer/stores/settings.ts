import { acceptHMRUpdate, defineStore } from 'pinia'
import { ref } from 'vue'
import {
  ADDRESS_BOOK_GROUPINGS,
  ADDRESS_BOOK_SORTS,
  type AddressBookGrouping,
  type AddressBookSort,
} from '@/helpers/addressBook'
import { SIGNERS, type Signer } from '@/helpers/signers'
import { DEFAULT_IDENTICON_STYLE, IDENTICON_STYLES, type IdenticonStyle } from '@/helpers/identiconStyles'

const DEFAULT_GROUPING: AddressBookGrouping = 'together'
const DEFAULT_SORT: AddressBookSort = 'name-asc'

// How a send is signed the first time a wallet is used. After that each
// wallet remembers the signer it last used (WalletItem.lastSigner).
export const DEFAULT_SIGNERS = SIGNERS
export type DefaultSigner = Signer
const DEFAULT_SIGNER: DefaultSigner = 'airgap'

export const useSettingsStore = defineStore('settings', () => {
  const showWalletQrCode = ref(true)
  const hasChosenNoPassword = ref(false)
  const biometricEnabled = ref(false)
  const addressBookGrouping = ref<AddressBookGrouping>(DEFAULT_GROUPING)
  const addressBookSort = ref<AddressBookSort>(DEFAULT_SORT)
  const defaultSigner = ref<DefaultSigner>(DEFAULT_SIGNER)
  const identiconStyle = ref<IdenticonStyle>(DEFAULT_IDENTICON_STYLE)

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
      defaultSigner.value = DEFAULT_SIGNERS.includes(settings.defaultSigner) ? settings.defaultSigner : DEFAULT_SIGNER
      identiconStyle.value = IDENTICON_STYLES.includes(settings.identiconStyle) ? settings.identiconStyle : DEFAULT_IDENTICON_STYLE
    } catch (e) {
      console.error('Failed to parse saved settings:', e)
      showWalletQrCode.value = true
      hasChosenNoPassword.value = false
      biometricEnabled.value = false
      addressBookGrouping.value = DEFAULT_GROUPING
      addressBookSort.value = DEFAULT_SORT
      defaultSigner.value = DEFAULT_SIGNER
      identiconStyle.value = DEFAULT_IDENTICON_STYLE
    }
  }

  // `changes` are values about to be applied: writing them first means a
  // failed save (which throws) leaves the live setting as it was stored.
  const persist = (changes: { defaultSigner?: DefaultSigner; identiconStyle?: IdenticonStyle } = {}) => {
    localStorage.setItem(
      'qrl-settings',
      JSON.stringify({
        showWalletQrCode: showWalletQrCode.value,
        hasChosenNoPassword: hasChosenNoPassword.value,
        biometricEnabled: biometricEnabled.value,
        addressBookGrouping: addressBookGrouping.value,
        addressBookSort: addressBookSort.value,
        defaultSigner: defaultSigner.value,
        identiconStyle: identiconStyle.value,
        ...changes,
      })
    )
  }
  const saveSettings = () => persist()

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

  const setDefaultSigner = (value: DefaultSigner) => {
    if (!DEFAULT_SIGNERS.includes(value)) return
    persist({ defaultSigner: value })
    defaultSigner.value = value
  }

  const setIdenticonStyle = (value: IdenticonStyle) => {
    if (!IDENTICON_STYLES.includes(value)) return
    persist({ identiconStyle: value })
    identiconStyle.value = value
  }

  const clearAllData = () => {
    localStorage.removeItem('qrl-wallets')
    localStorage.removeItem('qrl-settings')
    showWalletQrCode.value = true
    hasChosenNoPassword.value = false
    biometricEnabled.value = false
    addressBookGrouping.value = DEFAULT_GROUPING
    addressBookSort.value = DEFAULT_SORT
    defaultSigner.value = DEFAULT_SIGNER
    identiconStyle.value = DEFAULT_IDENTICON_STYLE
  }

  loadSettings()

  return {
    showWalletQrCode,
    hasChosenNoPassword,
    biometricEnabled,
    addressBookGrouping,
    addressBookSort,
    defaultSigner,
    identiconStyle,
    loadSettings,
    saveSettings,
    toggleWalletQrCode,
    setNoPasswordChoice,
    setBiometricEnabled,
    setAddressBookGrouping,
    setAddressBookSort,
    setDefaultSigner,
    setIdenticonStyle,
    clearAllData,
  }
})

// Development only: without this a hot reload keeps the old store object, so a
// newly added setting is missing until the window is reloaded.
if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useSettingsStore, import.meta.hot))
