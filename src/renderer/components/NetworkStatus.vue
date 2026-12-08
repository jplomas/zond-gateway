<template>
  <div 
    class="relative group flex items-center gap-2"
    role="tooltip"
  >
    <div 
      class="w-2 h-2 rounded-full cursor-help"
      :class="{
        'bg-red-500': status === 'offline',
        'bg-amber-500': status === 'connecting',
        'bg-green-500': status === 'connected'
      }"
    ></div>
    <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
      {{ statusText }}
    </div>
    
    <!-- Reconnect button -->
    <button
      v-if="status === 'offline'"
      @click="checkConnection"
      class="flex items-center justify-center w-5 h-5"
      :title="getButtonTitle"
    >
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        stroke-width="2" 
        stroke-linecap="round" 
        stroke-linejoin="round" 
        class="w-4 h-4 text-red-500"
      >
        <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
        <path d="M21 3v5h-5" />
      </svg>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed, nextTick } from 'vue'
import { useNetworkStore } from '@/stores/network'
import { useToastStore } from '@/stores/toast'
import { isSynced, getChainId } from '@/helpers/rpc'

const networkStore = useNetworkStore()
const toastStore = useToastStore()
const status = ref<'offline' | 'connecting' | 'connected'>('offline')
const statusText = ref('Offline')

// Add computed property for button title
const getButtonTitle = computed(() => {
  switch (status.value) {
    case 'connected':
      return 'Check connection'
    case 'connecting':
      return 'Connecting...'
    case 'offline':
      return 'Retry connection'
    default:
      return 'Check connection'
  }
})

// Function to check connection status
let connectionGeneration = 0
const checkConnection = async () => {
  const generation = ++connectionGeneration
  if (!networkStore.configured) {
    status.value = 'offline'; statusText.value = 'Configure a Chain ID and RPC endpoint in Settings'
    return
  }
  // Set connecting state first
  status.value = 'connecting'
  statusText.value = 'Connecting...'
  
  // Force a DOM update before proceeding
  await nextTick()
  
  // Add a small delay to ensure animation is visible
  await new Promise(resolve => setTimeout(resolve, 100))

  try {
    if (!networkStore.networkType) {
      status.value = 'offline'
      statusText.value = 'Offline'
      showErrorMessage('No network type selected')
      return
    }

    const url = networkStore.getApiUrl()
    if (!url) throw new Error('No RPC endpoint configured')

    const signal = AbortSignal.timeout(5000)
    if (await getChainId(url, signal) !== networkStore.customChainId) throw Error('RPC Chain ID does not match the configured network')
    const synced = await isSynced(url, signal)
    if (generation !== connectionGeneration) return
    if (synced) {
      status.value = 'connected'
      statusText.value = 'Connected'
    } else {
      status.value = 'offline'
      statusText.value = 'Node syncing'
      showErrorMessage('Node is still syncing')
    }
  } catch (err) {
    if (generation !== connectionGeneration) return
    const message = err instanceof Error ? err.message : 'Connection failed'
    status.value = 'offline'
    statusText.value = message
    showErrorMessage(
      networkStore.networkType === 'custom'
        ? `Cannot connect to ${networkStore.customEndpoint}`
        : `Cannot connect to ${networkStore.networkType} (${message})`
    )
  }
}

// Function to show error message
const showErrorMessage = (message: string) => {
  toastStore.showToast(message, 'error')
}

// Watch for network type changes or debug mode changes
watch([() => networkStore.networkType, () => networkStore.isDebugMode, () => networkStore.customEndpoint, () => networkStore.customChainId], ([newType, newDebugMode]) => {
  console.log(`🔄 Network type changed to: ${newType}${newDebugMode ? ' (Debug Mode)' : ''}`)
  // Immediately set connecting state before checking connection
  if (newType && newType !== 'custom') {
    status.value = 'connecting'
    statusText.value = 'Connecting'
  }
  checkConnection()
}, { immediate: true })

// Check connection periodically
onMounted(() => {
  checkConnection()
  // Set up periodic check every 30 seconds
  const interval = setInterval(checkConnection, 30000)
  
  // Clean up interval on component unmount
  onUnmounted(() => clearInterval(interval))
})
</script>

<style scoped>
.animate-spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style> 