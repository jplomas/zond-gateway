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
const checkConnection = async () => {
  // Set connecting state first
  status.value = 'connecting'
  statusText.value = 'Connecting...'
  
  // Force a DOM update before proceeding
  await nextTick()
  
  // Add a small delay to ensure animation is visible
  await new Promise(resolve => setTimeout(resolve, 100))

  try {
    if (!networkStore.networkType) {
      console.log('🔴 Network Status: Offline (No network type selected)')
      status.value = 'offline'
      statusText.value = 'Offline'
      showErrorMessage('No network type selected')
      return
    }

    // Keep display name capitalized for known types, but not for custom endpoints
    const displayNetwork = networkStore.networkType === 'custom'
      ? networkStore.customEndpoint
      : networkStore.networkType.charAt(0).toUpperCase() + networkStore.networkType.slice(1)
    // Use lowercase for API URL
    const urlNetwork = networkStore.networkType.toLowerCase()
    
    console.log(`🟡 Network Status: Connecting to ${displayNetwork}...${networkStore.isDebugMode ? ' (Debug Mode)' : ''}`)

    let url: string
    if (networkStore.networkType === 'custom') {
      // Assume customEndpoint is the full base URL, so just append /GetStats if needed
      url = networkStore.customEndpoint.endsWith('/GetStats')
        ? networkStore.customEndpoint
        : `${networkStore.customEndpoint.replace(/\/$/, '')}/GetStats`
    } else {
      // Use standard pattern for mainnet/testnet
      url = `${networkStore.getApiUrl()}/grpc/${urlNetwork}/GetStats`
    }
    console.log(`📡 Attempting connection to: ${url}`)
    
    const response = await fetch(url, {
      signal: AbortSignal.timeout(5000) // 5 second timeout
    })
    
    if (!response.ok) {
      throw new Error(`Unable to connect to ${displayNetwork} API endpoint`)
    }
    
    const data = await response.json()
    console.log('📥 Received node status:', data)

    // For testnet, we don't need to verify network ID since it's a development environment
    if (data?.node_info?.state === 'SYNCED') {
      console.log(`🟢 Network Status: Connected to ${displayNetwork} (Node synced)${networkStore.isDebugMode ? ' (Debug Mode)' : ''}`)
      status.value = 'connected'
      statusText.value = 'Connected'
    } else {
      console.log(`🔴 Network Status: Node not synced (state: ${data?.node_info?.state})`)
      status.value = 'offline'
      statusText.value = 'Node not synced'
      showErrorMessage(`${displayNetwork} node is not synced`)
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    
    let userMessage: string
    if (errorMessage.includes('Content Security Policy')) {
      userMessage = `Unable to connect to ${networkStore.networkType === 'custom' ? networkStore.customEndpoint : networkStore.networkType} API endpoint (CSP violation)`
    } else if (error instanceof Error && error.name === 'TimeoutError') {
      userMessage = `Unable to connect to ${networkStore.networkType === 'custom' ? networkStore.customEndpoint : networkStore.networkType} API endpoint (timeout)`
    } else {
      userMessage = networkStore.networkType === 'custom' 
        ? `Cannot connect to API at ${networkStore.customEndpoint}`
        : `Unable to connect to ${networkStore.networkType} API endpoint`
    }
    
    console.error('❌ Network connection failed:', {
      error: errorMessage,
      networkType: networkStore.networkType,
      debugMode: networkStore.isDebugMode,
      timestamp: new Date().toISOString()
    })
    
    status.value = 'offline'
    statusText.value = 'Connection failed'
    showErrorMessage(userMessage)
  }
}

// Function to show error message
const showErrorMessage = (message: string) => {
  toastStore.showToast(message, 'error')
}

// Watch for network type changes or debug mode changes
watch([() => networkStore.networkType, () => networkStore.isDebugMode], ([newType, newDebugMode]) => {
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