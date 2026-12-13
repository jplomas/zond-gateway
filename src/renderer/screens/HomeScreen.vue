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

    <div class="relative z-10 max-w-md w-full">
      <div v-if="showWelcomeMessage" class="space-y-8 text-center">
        <div class="space-y-4">
          <h1 class="text-4xl font-semibold tracking-tight text-text-primary text-balance">Welcome to Zond Gateway</h1>
          <p class="text-text-secondary text-pretty max-w-[42ch] mx-auto">
            An address book and signing gateway for QRL v2.0 networks. It keeps your
            addresses, builds and broadcasts transactions, and asks for your keys only at the
            moment of signing — it never stores them.
          </p>
          <p class="text-text-secondary text-sm text-pretty max-w-[42ch] mx-auto">
            Optionally set a password to gate access to your address book.
          </p>
        </div>

        <div class="space-y-3">
          <button
            type="button"
            @click="navigateToSettings"
            class="w-full py-2.5 px-4 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button hover:bg-[var(--button-hover-bg)] font-medium"
          >
            Set Password
          </button>
          <button
            type="button"
            @click="showNoPasswordWarning = true"
            class="w-full py-2 text-text-secondary hover:text-text-primary text-sm transition-colors"
          >
            Continue without a password
          </button>
        </div>
      </div>

      <div v-if="showNoPasswordWarning" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card">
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
            <button type="button" @click="showNoPasswordWarning = false" class="px-4 py-2 rounded-button border border-border-color bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary">
              Cancel
            </button>
            <button type="button" @click="proceedWithoutPassword" class="px-4 py-2 rounded-button bg-red-600 hover:bg-red-700 text-white">
              Continue
            </button>
          </div>
        </div>
      </div>

      <div v-if="!showWelcomeMessage && hasPassword && !isLocked" class="space-y-6 text-center">
        <Unlock class="w-10 h-10 mx-auto text-text-secondary" />
        <div class="space-y-2">
          <h1 class="text-3xl font-semibold tracking-tight text-text-primary">Zond Gateway Unlocked</h1>
          <p class="text-text-secondary text-pretty max-w-[42ch] mx-auto">
            Zond Gateway is an address book and signing gateway for QRL v2.0 networks. It keeps your
            addresses, builds and broadcasts transactions, and asks for your keys only at the
            moment of signing — it never stores them.
          </p>
        </div>
        <button
          type="button"
          @click="lockWallet"
          class="w-full py-2.5 px-4 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button hover:bg-[var(--button-hover-bg)] font-medium flex items-center justify-center gap-2"
        >
          <Lock class="w-4 h-4" />
          Lock
        </button>
      </div>

      <div v-else-if="!showWelcomeMessage && hasPassword && isLocked" class="space-y-6">
        <div class="text-center space-y-3">
          <Lock class="w-10 h-10 mx-auto text-text-secondary" />
          <h1 class="text-3xl font-semibold tracking-tight text-text-primary">Zond Gateway Locked</h1>
          <p v-if="localRemainingTime > 0" class="text-text-secondary tabular-nums">
            Wait {{ formatTime(localRemainingTime) }} before retrying.
          </p>
          <p v-else class="text-text-secondary text-pretty">
            Enter your password to open your address book.
            <span v-if="failedAttempts > 0" class="block mt-1 text-xs text-[var(--color-brand-danger)]">
              {{ failedAttempts >= 2 ? 'Each further failure locks for longer' : `${3 - failedAttempts} attempts remaining` }}
            </span>
          </p>
        </div>

        <button
          v-if="biometricAvailable && localRemainingTime === 0"
          type="button"
          @click="unlockWithBiometric"
          :disabled="isBiometricBusy"
          class="w-full py-2.5 px-4 bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-button border border-border-color flex items-center justify-center gap-2 disabled:opacity-50 font-medium"
        >
          <Fingerprint class="w-4 h-4" />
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
            class="w-full px-4 py-2 rounded-button border border-input-border bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
            placeholder="Enter your password"
          />
          <button
            type="submit"
            :disabled="!unlockPassword"
            class="w-full py-2.5 px-4 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button hover:bg-[var(--button-hover-bg)] flex items-center justify-center gap-2 disabled:opacity-50 font-medium"
          >
            <Unlock class="w-4 h-4" />
            Unlock
          </button>
        </form>
      </div>

      <div v-else-if="!showWelcomeMessage && !hasPassword" class="space-y-6 text-center">
        <Unlock class="w-10 h-10 mx-auto text-text-secondary" />
        <div class="space-y-2">
          <h1 class="text-3xl font-semibold tracking-tight text-text-primary">Zond Gateway Ready</h1>
          <p class="text-text-secondary text-pretty max-w-[42ch] mx-auto">
            Zond Gateway is an address book and signing gateway for QRL v2.0 networks. It keeps your
            addresses, builds and broadcasts transactions, and asks for your keys only at the
            moment of signing — it never stores them.
          </p>
          <p class="text-text-secondary text-sm text-pretty">
            No password is set. Open
            <router-link to="/settings" class="underline text-text-primary">Settings</router-link>
            to add one.
          </p>
        </div>
        <router-link to="/wallets" class="inline-flex w-full py-2.5 px-4 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button hover:bg-[var(--button-hover-bg)] items-center justify-center gap-2 font-medium">
          <Wallet class="w-4 h-4" />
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
const failedAttempts = computed(() => passwordStore.passwordState?.attempts ?? 0)
const localRemainingTime = ref(0)
const passwordInput = ref<HTMLInputElement | null>(null)
const biometricAvailable = ref(false)
const isBiometricBusy = ref(false)
let countdownTimer: number | null = null
const router = useRouter()

// Counts down a lockout. The deadline is persisted by the store, so it
// survives a restart; this only mirrors it for display.
const syncCountdown = () => {
  localRemainingTime.value = passwordStore.remainingSeconds()
  if (localRemainingTime.value > 0 && countdownTimer === null) {
    countdownTimer = window.setInterval(syncCountdown, 1000)
  } else if (localRemainingTime.value === 0 && countdownTimer !== null) {
    clearInterval(countdownTimer)
    countdownTimer = null
    nextTick(() => passwordInput.value?.focus())
  }
}
watch(() => passwordStore.retryAfter, syncCountdown, { immediate: true })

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
  // Let the field clear before the (deliberately slow) password check runs.
  await nextTick()
  passwordStore.unlockWallet(tempPassword)
}

const unlockWithBiometric = async () => {
  if (!biometricAvailable.value || passwordStore.remainingSeconds() > 0) return
  isBiometricBusy.value = true
  try {
    const result = await window.zond?.biometric.unlock()
    if (!result) return
    if (result.success) {
      const ok = passwordStore.unlockWallet(result.password)
      if (!ok) {
        toastStore.showToast('Stored credential mismatch — re-enable biometrics', 'error')
        await window.zond?.biometric.clear()
        settingsStore.setBiometricEnabled(false)
        biometricAvailable.value = false
      }
    } else if (result.error) {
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
  passwordStore.lockWallet()
  await nextTick()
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
    const probe = await window.zond?.biometric.status()
    biometricAvailable.value = Boolean(probe?.available)
  } catch {
    biometricAvailable.value = false
  }
}

watch(() => settingsStore.biometricEnabled, refreshBiometricAvailability)
watch(isLocked, refreshBiometricAvailability)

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
