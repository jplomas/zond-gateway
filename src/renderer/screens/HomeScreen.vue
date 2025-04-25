<template>
  <div class="min-h-screen flex flex-col items-center justify-center p-4">
    <!-- Debug Button -->
    <button
      @click="clearState"
      class="fixed top-4 right-4 p-2 text-sm text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
    >
      Debug: Clear State
    </button>

    <div v-if="showWelcomeMessage" class="max-w-md w-full space-y-6">
      <div class="text-center">
        <h1 class="text-3xl font-bold text-text-primary mb-4">Welcome to XMSSential</h1>
        <p class="text-text-secondary mb-6">Would you like to set a password to secure your wallet?</p>
      </div>
      
      <div class="space-y-4">
        <button
          @click="navigateToSettings"
          class="w-full py-2 px-4 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg hover:bg-[var(--button-hover-bg)] transition-colors"
        >
          Set Password
        </button>
        
        <button
          @click="showNoPasswordWarning = true"
          class="w-full py-2 px-4 bg-[var(--button-secondary-bg)] text-[var(--button-secondary-text)] rounded-lg hover:bg-[var(--button-secondary-hover-bg)] transition-colors"
        >
          Continue Without Password
        </button>
      </div>
    </div>

    <!-- No Password Warning Modal -->
    <div v-if="showNoPasswordWarning" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-[var(--qrl-dark)] dark:text-text-primary">Warning</h2>
          <button
            @click="showNoPasswordWarning = false"
            class="p-2 text-[var(--qrl-dark)] dark:text-text-secondary hover:text-[var(--qrl-dark)]/80 dark:hover:text-text-primary transition-colors"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <div class="mb-4">
          <p class="text-[var(--qrl-dark)] dark:text-text-secondary mb-2">
            Proceeding without a password means your wallet data will not be encrypted. Anyone with access to your device could access your funds.
          </p>
          <p class="text-[var(--qrl-dark)] dark:text-text-secondary font-medium">
            Are you sure you want to continue without a password?
          </p>
        </div>
        <div class="flex justify-end gap-4">
          <button
            @click="showNoPasswordWarning = false"
            class="px-4 py-2 rounded-lg border border-border-color bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-[var(--qrl-dark)] dark:text-white"
          >
            Cancel
          </button>
          <button
            @click="proceedWithoutPassword"
            class="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white"
          >
            Continue Without Password
          </button>
        </div>
      </div>
    </div>

    <div v-else-if="hasPassword && !isLocked" class="max-w-md w-full space-y-6">
      <div class="text-center">
        <Unlock class="w-16 h-16 mx-auto text-[var(--qrl-dark)] dark:text-text-primary mb-4" />
        <h1 class="text-3xl font-bold text-text-primary mb-2">Wallet Unlocked</h1>
        <p class="text-text-secondary mb-4">
          Your wallet is ready to use
        </p>
        <button
          @click="lockWallet"
          class="w-full py-2 px-4 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg hover:bg-[var(--button-hover-bg)] transition-colors flex items-center justify-center gap-2"
        >
          <Lock class="w-5 h-5" />
          Lock Wallet
        </button>
      </div>
    </div>

    <div v-else-if="hasPassword && isLocked" class="max-w-md w-full space-y-6">
      <div class="text-center">
        <Lock class="w-16 h-16 mx-auto text-[var(--qrl-dark)] dark:text-text-primary mb-4" />
        <h1 class="text-3xl font-bold text-text-primary mb-2">Wallet Locked</h1>
        <p v-if="localRemainingTime > 0" class="text-text-secondary">
          Please wait {{ formatTime(localRemainingTime) }} before trying again
          <span class="block mt-1 text-sm text-red-500">
            Too many failed attempts
          </span>
        </p>
        <p v-else class="text-text-secondary">
          Enter your password to unlock
          <span v-if="failedAttempts > 0" class="block mt-1 text-sm text-red-500">
            {{ failedAttempts >= 2 ? 'Next failed attempt will lock the wallet for 30 seconds' : `${3 - failedAttempts} attempts remaining before timeout` }}
          </span>
        </p>
      </div>
      
      <form v-if="localRemainingTime === 0" @submit.prevent="unlockWallet" class="space-y-4">
        <div>
          <label for="unlockPassword" class="block text-sm font-medium text-text-primary mb-1">Password</label>
          <input
            id="unlockPassword"
            v-model="unlockPassword"
            type="password"
            required
            class="w-full px-4 py-2 rounded-lg border border-border-color bg-bg-primary text-text-primary focus:outline-none focus:ring-2 focus:ring-[var(--qrl-dark)]"
            placeholder="Enter your password"
          />
        </div>
        
        <button
          type="submit"
          class="w-full py-2 px-4 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg hover:bg-[var(--button-hover-bg)] dark:bg-[var(--button-primary-bg)] dark:text-[var(--button-primary-text)] dark:hover:bg-[var(--button-hover-bg)] dark:border dark:border-[var(--button-primary-border)] dark:hover:border-[var(--button-hover-border)] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="!unlockPassword"
        >
          <Unlock class="w-5 h-5" />
          Unlock
        </button>
      </form>
    </div>

    <div v-else-if="!showWelcomeMessage" class="max-w-md w-full space-y-6">
      <div class="text-center">
        <Unlock class="w-16 h-16 mx-auto text-[var(--qrl-dark)] dark:text-text-primary mb-4" />
        <h1 class="text-3xl font-bold text-text-primary mb-2">No Password Set</h1>
        <p class="text-text-secondary mb-4">
          XMSSential is not password protected
        </p>
        <router-link 
          to="/settings" 
          class="text-[var(--qrl-dark)] dark:text-text-primary hover:text-[var(--qrl-dark)]/80 dark:hover:text-text-primary/80 underline"
          @click="navigateToSettings"
        >
          Set a password in Settings
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { Lock, Unlock, X } from 'lucide-vue-next'
import { usePasswordStore } from '@/stores/password'
import { useSettingsStore } from '@/stores/settings'
import { useThemeStore } from '@/stores/theme'
import { useRouter } from 'vue-router'

// Define wallet interface
interface WalletItem {
  id: string
  name: string
  address: string
  balance: number
  seedPhrase?: string
  otsKeysUsed?: number[]
}

// Define custom event type
interface WalletUpdateEvent extends CustomEvent {
  detail: {
    id: string
    name: string
  }
}

const passwordStore = usePasswordStore()
const settingsStore = useSettingsStore()
const themeStore = useThemeStore()
const unlockPassword = ref('')
const showNoPasswordWarning = ref(false)
const wallets = ref<WalletItem[]>([])
const failedAttempts = ref(0)
const localRemainingTime = ref(0)
let countdownTimer: number | null = null
const router = useRouter()

// Watch for changes in the lock state
watch(() => passwordStore.passwordState?.lockedUntil, (newVal) => {
  if (newVal === Number.MAX_SAFE_INTEGER) {
    // Manual lock - no countdown needed
    return
  }
  if (newVal) {
    // Clear any existing timer
    if (countdownTimer) {
      clearInterval(countdownTimer)
    }
    // Set initial remaining time
    localRemainingTime.value = Math.ceil((newVal - Date.now()) / 1000)
    // Start the countdown timer
    countdownTimer = window.setInterval(() => {
      localRemainingTime.value = Math.max(0, localRemainingTime.value - 1)
      console.log('Countdown tick:', localRemainingTime.value)
      // Check if lock has expired
      if (localRemainingTime.value <= 0) {
        if (countdownTimer) {
          clearInterval(countdownTimer)
          countdownTimer = null
        }
        // Force a state update
        passwordStore.loadPasswordState()
      }
    }, 1000)
  } else {
    // Clear the timer if no lock
    if (countdownTimer) {
      clearInterval(countdownTimer)
      countdownTimer = null
    }
    localRemainingTime.value = 0
  }
}, { immediate: true })

const hasPassword = computed(() => {
  return passwordStore.hasPassword
})

const isLocked = computed(() => {
  return passwordStore.isLocked
})

const showWelcomeMessage = computed(() => {
  return !hasPassword.value && !settingsStore.hasChosenNoPassword
})

const proceedWithoutPassword = () => {
  settingsStore.setNoPasswordChoice(true)
  showNoPasswordWarning.value = false
}

const unlockWallet = async () => {
  if (!unlockPassword.value) {
    console.log('No password entered')
    return
  }

  console.log('Attempting to unlock with password:', unlockPassword.value)
  console.log('Password store state:', passwordStore.passwordState)

  // Store the password temporarily
  const tempPassword = unlockPassword.value
  // Clear the password input
  unlockPassword.value = ''

  // Try to unlock using the store's method
  const success = passwordStore.unlockWallet(tempPassword)
  console.log('Unlock result:', success)

  if (success) {
    console.log('Wallet unlocked successfully')
    // Reset failed attempts
    failedAttempts.value = 0
    // Force a state update
    await nextTick()
    console.log('Wallet unlocked, current state:', passwordStore.passwordState)
  } else {
    console.log('Unlock failed, incrementing failed attempts')
    failedAttempts.value++
    // Start timeout after 3 failed attempts
    if (failedAttempts.value >= 3) {
      // Lock for 30 seconds
      const lockoutTime = 30
      console.log(`Failed attempt ${failedAttempts.value}, locked for ${lockoutTime} seconds`)
      // Let the store handle the lockout
      passwordStore.handleFailedAttempt(lockoutTime)
    }
  }
}

const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
}

const clearState = () => {
  localStorage.clear()
  window.location.reload()
}

// Load wallets from localStorage
const loadWallets = () => {
  const savedWallets = localStorage.getItem('qrl-wallets')
  if (savedWallets) {
    try {
      wallets.value = JSON.parse(savedWallets)
    } catch (e) {
      console.error('Failed to parse saved wallets:', e)
      wallets.value = []
    }
  } else {
    wallets.value = []
  }
}

// Handle wallet update event
const handleWalletUpdate = (event: Event) => {
  const { id, name } = (event as WalletUpdateEvent).detail
  const index = wallets.value.findIndex(w => w.id === id)
  if (index !== -1) {
    wallets.value[index].name = name
    saveWallets()
  }
}

// Save wallets to localStorage
const saveWallets = () => {
  localStorage.setItem('qrl-wallets', JSON.stringify(wallets.value))
}

const lockWallet = async () => {
  console.log('Locking wallet from HomeScreen')
  // Reset failed attempts
  failedAttempts.value = 0
  // Lock the wallet without any delay
  passwordStore.lockWallet()
  // Force a state update
  await nextTick()
  // Reload the password state
  passwordStore.loadPasswordState()
  console.log('Wallet locked, current state:', passwordStore.passwordState)
}

const navigateToSettings = () => {
  router.push('/settings?setPassword=true&isInitialSetup=true')
}

onMounted(() => {
  // Initialize theme on component mount
  themeStore.applyTheme()
  
  // Load wallets
  loadWallets()

  // Add event listener for wallet updates
  window.addEventListener('wallet-updated', handleWalletUpdate)
})

// Clean up event listeners
onUnmounted(() => {
  window.removeEventListener('wallet-updated', handleWalletUpdate)
})
</script> 