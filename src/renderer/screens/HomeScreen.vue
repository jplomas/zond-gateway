<template>
  <div class="min-h-screen flex flex-col items-center justify-center p-4 relative">
    <video
      class="fixed inset-0 w-full h-full object-cover opacity-20 dark:opacity-10 z-0"
      autoplay
      loop
      muted
      playsinline
    >
      <source src="@public/videos/background.mp4" type="video/mp4">
    </video>

    <div class="relative z-10 bg-white/80 dark:bg-black/30 backdrop-blur-sm rounded-xl p-8 max-w-md w-full border border-border-color">
      <div v-if="showWelcomeMessage" class="space-y-6">
        <div class="text-center">
          <h1 class="text-3xl font-bold text-text-primary mb-3">Welcome to Zond</h1>
          <p class="text-text-secondary mb-4 text-sm">
            A desktop wallet for QRL v2.0 (ML-DSA-87). The app stores addresses only —
            seeds never touch disk.
          </p>
          <p class="text-text-secondary text-sm">
            Optionally set a password to gate access to your address book.
          </p>
        </div>

        <div class="space-y-3">
          <button
            type="button"
            @click="navigateToSettings"
            class="w-full py-2 px-4 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg hover:bg-[var(--button-hover-bg)] transition-colors"
          >
            Set Password
          </button>
          <button
            type="button"
            @click="showNoPasswordWarning = true"
            class="w-full py-2 px-4 bg-[var(--button-secondary-bg)] text-[var(--button-secondary-text)] rounded-lg hover:bg-[var(--button-secondary-hover-bg)] transition-colors"
          >
            Continue Without Password
          </button>
        </div>
      </div>

      <div v-if="showNoPasswordWarning" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-xl font-semibold text-text-primary">Skip Password?</h2>
            <button type="button" @click="showNoPasswordWarning = false" class="p-2 text-text-secondary hover:text-text-primary" aria-label="Close">
              <X class="w-5 h-5" />
            </button>
          </div>
          <p class="text-text-secondary text-sm mb-4">
            Without a password, anyone with access to this device can view your address
            book. The app still doesn't store any signing keys.
          </p>
          <div class="flex justify-end gap-3">
            <button type="button" @click="showNoPasswordWarning = false" class="px-4 py-2 rounded-lg border border-border-color bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary">
              Cancel
            </button>
            <button type="button" @click="proceedWithoutPassword" class="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white">
              Continue
            </button>
          </div>
        </div>
      </div>

      <div v-if="!showWelcomeMessage && hasPassword && !isLocked" class="space-y-6">
        <div class="text-center">
          <Unlock class="w-12 h-12 mx-auto text-text-primary mb-3" />
          <h1 class="text-2xl font-bold text-text-primary mb-1">Wallet Unlocked</h1>
          <p class="text-text-secondary text-sm mb-4">Ready to use.</p>
          <button
            type="button"
            @click="lockWallet"
            class="w-full py-2 px-4 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg hover:bg-[var(--button-hover-bg)] transition-colors flex items-center justify-center gap-2"
          >
            <Lock class="w-5 h-5" />
            Lock
          </button>
        </div>
      </div>

      <div v-else-if="!showWelcomeMessage && hasPassword && isLocked" class="space-y-6">
        <div class="text-center">
          <Lock class="w-12 h-12 mx-auto text-text-primary mb-3" />
          <h1 class="text-2xl font-bold text-text-primary mb-1">Wallet Locked</h1>
          <p v-if="localRemainingTime > 0" class="text-text-secondary text-sm">
            Wait {{ formatTime(localRemainingTime) }} before retrying.
          </p>
          <p v-else class="text-text-secondary text-sm">
            Enter your password to unlock.
            <span v-if="failedAttempts > 0" class="block mt-1 text-xs text-red-500">
              {{ failedAttempts >= 2 ? 'Next failure locks for 30 seconds' : `${3 - failedAttempts} attempts remaining` }}
            </span>
          </p>
        </div>

        <button
          v-if="biometricAvailable && localRemainingTime === 0"
          type="button"
          @click="unlockWithBiometric"
          :disabled="isBiometricBusy"
          class="w-full py-2 px-4 bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-lg border border-border-color flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Fingerprint class="w-5 h-5" />
          {{ isBiometricBusy ? 'Waiting…' : 'Unlock with Touch ID' }}
        </button>

        <form v-if="localRemainingTime === 0" @submit.prevent="unlockWallet" class="space-y-3">
          <label for="unlockPassword" class="block text-sm font-medium text-text-primary">Password</label>
          <input
            id="unlockPassword"
            name="unlockPassword"
            ref="passwordInput"
            v-model="unlockPassword"
            type="password"
            required
            autofocus
            class="w-full px-4 py-2 rounded-lg border border-input-border bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
            placeholder="Enter your password"
          />
          <button
            type="submit"
            :disabled="!unlockPassword"
            class="w-full py-2 px-4 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg hover:bg-[var(--button-hover-bg)] flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Unlock class="w-5 h-5" />
            Unlock
          </button>
        </form>
      </div>

      <div v-else-if="!showWelcomeMessage && !hasPassword" class="space-y-6 text-center">
        <Unlock class="w-12 h-12 mx-auto text-text-primary mb-3" />
        <h1 class="text-2xl font-bold text-text-primary mb-1">Zond Ready</h1>
        <p class="text-text-secondary text-sm mb-4">
          No password is set. Open
          <router-link to="/settings" class="underline text-text-primary">Settings</router-link>
          to add one.
        </p>
        <router-link to="/wallets" class="inline-flex w-full py-2 px-4 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg hover:bg-[var(--button-hover-bg)] items-center justify-center gap-2">
          <Wallet class="w-5 h-5" />
          Go to Wallets
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { Lock, Unlock, X, Fingerprint, Wallet } from 'lucide-vue-next'
import { usePasswordStore } from '@/stores/password'
import { useSettingsStore } from '@/stores/settings'
import { useThemeStore } from '@/stores/theme'
import { useRouter } from 'vue-router'
import { useToastStore } from '@/stores/toast'

const passwordStore = usePasswordStore()
const settingsStore = useSettingsStore()
const themeStore = useThemeStore()
const toastStore = useToastStore()
const unlockPassword = ref('')
const showNoPasswordWarning = ref(false)
const failedAttempts = ref(0)
const localRemainingTime = ref(0)
const passwordInput = ref<HTMLInputElement | null>(null)
const biometricAvailable = ref(false)
const isBiometricBusy = ref(false)
let countdownTimer: number | null = null
const router = useRouter()

watch(
  () => passwordStore.passwordState?.lockedUntil,
  newVal => {
    if (newVal === Number.MAX_SAFE_INTEGER) return
    if (newVal) {
      if (countdownTimer) clearInterval(countdownTimer)
      localRemainingTime.value = Math.ceil((newVal - Date.now()) / 1000)
      countdownTimer = window.setInterval(() => {
        localRemainingTime.value = Math.max(0, localRemainingTime.value - 1)
        if (localRemainingTime.value <= 0) {
          if (countdownTimer) {
            clearInterval(countdownTimer)
            countdownTimer = null
          }
          passwordStore.loadPasswordState()
        }
      }, 1000)
    } else {
      if (countdownTimer) {
        clearInterval(countdownTimer)
        countdownTimer = null
      }
      localRemainingTime.value = 0
    }
  },
  { immediate: true }
)

const hasPassword = computed(() => passwordStore.hasPassword)
const isLocked = computed(() => passwordStore.isLocked)

watch(isLocked, newVal => {
  if (newVal && hasPassword.value) {
    nextTick(() => passwordInput.value?.focus())
  }
}, { immediate: true })

const showWelcomeMessage = computed(
  () => !hasPassword.value && !settingsStore.hasChosenNoPassword
)

const proceedWithoutPassword = () => {
  settingsStore.setNoPasswordChoice(true)
  showNoPasswordWarning.value = false
}

const unlockWallet = async () => {
  if (!unlockPassword.value) return
  const tempPassword = unlockPassword.value
  unlockPassword.value = ''
  const success = passwordStore.unlockWallet(tempPassword)
  if (success) {
    failedAttempts.value = 0
    await nextTick()
  } else {
    failedAttempts.value++
    if (failedAttempts.value >= 3) {
      passwordStore.handleFailedAttempt(30)
    }
  }
}

const unlockWithBiometric = async () => {
  if (!biometricAvailable.value) return
  isBiometricBusy.value = true
  try {
    const result = await window.electron.ipcRenderer.invoke(
      'biometric-unlock',
      'Unlock Zond Wallet'
    )
    if (result?.success && typeof result.password === 'string') {
      const ok = passwordStore.unlockWallet(result.password)
      if (!ok) {
        toastStore.showToast('Stored credential mismatch — re-enable biometrics', 'error')
        await window.electron.ipcRenderer.invoke('biometric-clear')
        settingsStore.setBiometricEnabled(false)
        biometricAvailable.value = false
      }
    } else if (result?.error) {
      toastStore.showToast(result.error, 'error')
    }
  } catch (err) {
    console.error('Biometric unlock failed:', err)
  } finally {
    isBiometricBusy.value = false
  }
}

const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60)
  const remaining = seconds % 60
  return `${minutes}:${remaining.toString().padStart(2, '0')}`
}

const lockWallet = async () => {
  failedAttempts.value = 0
  passwordStore.lockWallet()
  await nextTick()
  passwordStore.loadPasswordState()
}

const navigateToSettings = () => {
  router.push('/settings?setPassword=true&isInitialSetup=true')
}

const refreshBiometricAvailability = async () => {
  if (!settingsStore.biometricEnabled) {
    biometricAvailable.value = false
    return
  }
  try {
    const probe = await window.electron.ipcRenderer.invoke('biometric-available')
    biometricAvailable.value = Boolean(probe?.available)
  } catch {
    biometricAvailable.value = false
  }
}

watch(() => settingsStore.biometricEnabled, refreshBiometricAvailability)

onMounted(() => {
  themeStore.applyTheme()
  refreshBiometricAvailability()
  if (hasPassword.value && isLocked.value) {
    nextTick(() => passwordInput.value?.focus())
  }
})

onUnmounted(() => {
  if (countdownTimer) clearInterval(countdownTimer)
})
</script>

<style scoped>
video {
  transition: opacity 0.3s ease-in-out;
}
</style>
