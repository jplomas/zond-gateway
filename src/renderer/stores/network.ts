import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { TESTNET, validateCustomNetwork } from '@/helpers/network-config'
export type NetworkType = 'mainnet' | 'testnet' | 'custom'
export const useNetworkStore = defineStore('network', () => {
  // Testnet is the default. Mainnet does not exist yet and cannot be selected.
  const networkType = ref<NetworkType>('testnet')
  // The saved custom network. It is kept while Testnet is selected.
  const customEndpoint = ref('')
  const customChainId = ref('')
  const isDebugMode = ref(false)
  const lastNetworkCheck = ref(0)
  const customConfigured = computed(() => {
    try { validateCustomNetwork(customEndpoint.value, customChainId.value); return true }
    catch { return false }
  })
  const configured = computed(() => networkType.value === 'testnet' || customConfigured.value)
  /** Chain ID of the selected network. */
  const chainId = computed(() => networkType.value === 'testnet' ? TESTNET.chainId : customChainId.value)
  const getApiUrl = () => networkType.value === 'testnet' ? TESTNET.endpoint : customConfigured.value ? customEndpoint.value : ''
  const tellMain = () => { window?.zond?.setRpcEndpoint(getApiUrl())?.catch(() => {}) }
  const loadNetworkSettings = () => {
    networkType.value = 'testnet'
    customEndpoint.value = ''; customChainId.value = ''
    try {
      const settings = JSON.parse(localStorage.getItem('qrl-network-settings') || 'null')
      customEndpoint.value = typeof settings?.endpoint === 'string' ? settings.endpoint : ''
      customChainId.value = typeof settings?.chainId === 'string' ? settings.chainId : ''
      try {
        const checked = validateCustomNetwork(customEndpoint.value, customChainId.value)
        customEndpoint.value = checked.endpoint; customChainId.value = checked.chainId
      } catch { /* Keep incomplete values editable; a custom network stays unconfigured. */ }
      // A saved custom choice is kept, complete or not: it never silently
      // becomes another network. So is a saved Mainnet choice, which has no
      // network to connect to. Everything else starts on Testnet.
      if (settings?.type === 'custom' || settings?.type === 'mainnet') networkType.value = 'custom'
      if (settings?.type === 'mainnet') { customEndpoint.value = ''; customChainId.value = '' }
      isDebugMode.value = settings?.isDebugMode === true
      lastNetworkCheck.value = 0
    } catch { isDebugMode.value = false; lastNetworkCheck.value = 0 }
  }
  const persist = (type: NetworkType, endpoint: string, id: string, checkedAt: number) =>
    localStorage.setItem('qrl-network-settings', JSON.stringify({
      type, endpoint, chainId: id, isDebugMode: isDebugMode.value, lastNetworkCheck: checkedAt }))
  const saveNetworkSettings = () => {
    persist(networkType.value, customEndpoint.value, customChainId.value, lastNetworkCheck.value)
    tellMain()
  }
  const setNetworkType = (type: NetworkType) => {
    if (type === 'mainnet') throw Error('Mainnet is not available yet.')
    if (type !== 'testnet' && type !== 'custom') throw Error('Unknown network.')
    // Persist first so a failed save does not leave a partially changed network.
    persist(type, customEndpoint.value, customChainId.value, 0)
    networkType.value = type
    lastNetworkCheck.value = 0
    tellMain()
  }
  const setCustomNetwork = (endpoint: string, id: string) => {
    const checked = validateCustomNetwork(endpoint, id)
    persist('custom', checked.endpoint, checked.chainId, 0)
    networkType.value = 'custom'
    customEndpoint.value = checked.endpoint
    customChainId.value = checked.chainId
    lastNetworkCheck.value = 0
    tellMain()
  }
  const resetNetworkSettings = () => {
    // Persist first so a failed save leaves the current network untouched.
    localStorage.setItem('qrl-network-settings', JSON.stringify({
      type: 'testnet', endpoint: '', chainId: '', isDebugMode: false, lastNetworkCheck: 0 }))
    networkType.value = 'testnet'; customEndpoint.value = ''; customChainId.value = ''
    lastNetworkCheck.value = 0; isDebugMode.value = false
    tellMain()
  }
  const getCurrentEndpoint = () => getApiUrl() || 'Configure a custom network'
  const toggleDebugMode = () => { isDebugMode.value = !isDebugMode.value; saveNetworkSettings() }
  const shouldCheckNetwork = (force = false) => force || Date.now() - lastNetworkCheck.value > 10 * 60 * 1000
  const updateLastNetworkCheck = () => { lastNetworkCheck.value = Date.now(); saveNetworkSettings() }
  loadNetworkSettings()
  tellMain()
  return {networkType,customEndpoint,customChainId,chainId,configured,isDebugMode,lastNetworkCheck,
    loadNetworkSettings,saveNetworkSettings,setNetworkType,setCustomNetwork,resetNetworkSettings,
    getApiUrl,getCurrentEndpoint,toggleDebugMode,shouldCheckNetwork,updateLastNetworkCheck}
})
