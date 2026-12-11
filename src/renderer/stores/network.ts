import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { validateCustomNetwork } from '@/helpers/network-config'
export type NetworkType = 'mainnet' | 'testnet' | 'custom'
export const useNetworkStore = defineStore('network', () => {
  const networkType = ref<NetworkType>('custom')
  const customEndpoint = ref('')
  const customChainId = ref('')
  const isDebugMode = ref(false)
  const lastNetworkCheck = ref(0)
  const configured = computed(() => {
    try { validateCustomNetwork(customEndpoint.value, customChainId.value); return true }
    catch { return false }
  })
  const loadNetworkSettings = () => {
    networkType.value = 'custom'
    customEndpoint.value = ''; customChainId.value = ''
    try {
      const settings = JSON.parse(localStorage.getItem('qrl-network-settings') || 'null')
      // Disabled presets never silently become a custom network. Keep an old
      // custom endpoint visible, but require its Chain ID before making requests.
      if (settings?.type === 'custom') {
        customEndpoint.value = typeof settings.endpoint === 'string' ? settings.endpoint : ''
        customChainId.value = typeof settings.chainId === 'string' ? settings.chainId : ''
        try {
          const checked = validateCustomNetwork(customEndpoint.value, customChainId.value)
          customEndpoint.value = checked.endpoint; customChainId.value = checked.chainId
        } catch { /* Keep incomplete values editable; configured stays false. */ }
      }
      isDebugMode.value = settings?.isDebugMode === true
      lastNetworkCheck.value = 0
    } catch { isDebugMode.value = false; lastNetworkCheck.value = 0 }
  }
  const saveNetworkSettings = () => {
    const settings = {type: 'custom', endpoint: customEndpoint.value, chainId: customChainId.value,
      isDebugMode: isDebugMode.value, lastNetworkCheck: lastNetworkCheck.value}
    localStorage.setItem('qrl-network-settings', JSON.stringify(settings))
    window?.electron?.ipcRenderer?.invoke?.('save-network-settings', settings)?.catch(() => {})
    window?.electron?.ipcRenderer?.send?.('update-csp-endpoint', configured.value ? customEndpoint.value : '')
  }
  const setNetworkType = (type: NetworkType) => {
    if (type !== 'custom') throw Error('Mainnet and Testnet presets are unavailable during prerelease.')
    networkType.value = type
  }
  const setCustomNetwork = (endpoint: string, chainId: string) => {
    const checked = validateCustomNetwork(endpoint, chainId)
    // Persist first so a failed save does not leave a partially changed network.
    localStorage.setItem('qrl-network-settings', JSON.stringify({type:'custom', ...checked, isDebugMode:isDebugMode.value,lastNetworkCheck:0}))
    networkType.value = 'custom'
    customEndpoint.value = checked.endpoint
    customChainId.value = checked.chainId
    lastNetworkCheck.value = 0
    const settings = {type:'custom', ...checked, isDebugMode:isDebugMode.value,lastNetworkCheck:0}
    window?.electron?.ipcRenderer?.invoke?.('save-network-settings', settings)?.catch(() => {})
    window?.electron?.ipcRenderer?.send?.('update-csp-endpoint', checked.endpoint)
  }
  const resetNetworkSettings = () => {
    networkType.value = 'custom'; customEndpoint.value = ''; customChainId.value = ''
    lastNetworkCheck.value = 0; isDebugMode.value = false
    saveNetworkSettings()
  }
  const getApiUrl = () => configured.value ? customEndpoint.value : ''
  const getCurrentEndpoint = () => getApiUrl() || 'Configure a custom network'
  const toggleDebugMode = () => { isDebugMode.value = !isDebugMode.value; saveNetworkSettings() }
  const shouldCheckNetwork = (force = false) => force || Date.now() - lastNetworkCheck.value > 10 * 60 * 1000
  const updateLastNetworkCheck = () => { lastNetworkCheck.value = Date.now(); saveNetworkSettings() }
  loadNetworkSettings()
  window?.electron?.ipcRenderer?.send?.('update-csp-endpoint', getApiUrl())
  return {networkType,customEndpoint,customChainId,configured,isDebugMode,lastNetworkCheck,
    loadNetworkSettings,saveNetworkSettings,setNetworkType,setCustomNetwork,resetNetworkSettings,
    getApiUrl,getCurrentEndpoint,toggleDebugMode,shouldCheckNetwork,updateLastNetworkCheck}
})
