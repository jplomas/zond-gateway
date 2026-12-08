<template>
  <div class="max-w-xl mx-auto">
    <h1 class="text-2xl font-semibold tracking-tight text-text-primary mb-8">Create New Wallet</h1>

    <form class="space-y-6" @submit.prevent="handleCreateWallet">
      <div>
        <label for="walletTitle" class="block text-sm font-medium text-text-secondary mb-2">
          Wallet Name <span class="text-text-secondary/70 font-normal">(optional)</span>
        </label>
        <input
          id="walletTitle"
          name="walletTitle"
          v-model="walletTitle"
          type="text"
          class="w-full bg-input-bg text-input-text rounded-button px-4 py-2.5 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border"
          placeholder="New Wallet"
        />
        <p class="mt-1.5 text-xs text-text-secondary">
          Defaults to "New Wallet" if blank.
        </p>
      </div>

      <div class="rounded-card border border-[var(--color-brand-warning)]/30 bg-[var(--color-brand-warning-soft)] p-4 text-sm text-[var(--color-brand-warning-hover)] flex items-start gap-2.5">
        <AlertTriangle class="w-4 h-4 mt-0.5 flex-shrink-0" />
        <span class="text-pretty">
          This app does <strong class="font-semibold">not</strong> store your seed or mnemonic. The address is
          added to your address book; the secrets are shown once for you to back up.
          Lose the backup and the wallet is gone.
        </span>
      </div>

      <button
        type="submit"
        :disabled="isCreating"
        class="w-full bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2.5 flex items-center justify-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--button-hover-bg)] transition-colors"
      >
        <component :is="isCreating ? Loader : PlusCircle" class="w-4 h-4" :class="{ 'animate-spin': isCreating }" />
        {{ isCreating ? 'Creating...' : 'Create Wallet' }}
      </button>
    </form>

    <div v-if="walletCreated" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-2xl w-full shadow-card">
        <div class="flex justify-between items-center mb-6">
          <h2 class="text-xl font-semibold text-text-primary">Wallet Created — Back It Up</h2>
          <button
            type="button"
            @click="discardWallet"
            class="p-2 text-text-secondary hover:text-text-primary transition-colors"
            aria-label="Discard wallet"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <div class="space-y-5">
          <div class="flex items-center gap-4">
            <Identicon :hex="identiconHex" :size="64" />
            <div class="min-w-0 flex-1">
              <p class="text-sm text-text-secondary">Address</p>
              <code class="block font-mono text-sm break-all text-text-primary">{{ walletAddress }}</code>
            </div>
            <button
              type="button"
              @click="copyToClipboard(walletAddress, 'address')"
              class="p-2 text-text-secondary hover:text-text-primary transition-colors"
              aria-label="Copy address"
            >
              <Copy class="w-5 h-5" />
            </button>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">Mnemonic</label>
            <div class="flex items-start gap-2">
              <code class="flex-1 bg-bg-secondary text-text-primary rounded px-3 py-2 font-mono text-sm break-words border border-border-color">{{ mnemonic }}</code>
              <button
                type="button"
                @click="copyToClipboard(mnemonic, 'mnemonic')"
                class="p-2 text-text-secondary hover:text-text-primary transition-colors"
                aria-label="Copy mnemonic"
              >
                <Copy class="w-5 h-5" />
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">Hex seed</label>
            <div class="flex items-start gap-2">
              <code class="flex-1 bg-bg-secondary text-text-primary rounded px-3 py-2 font-mono text-xs break-all border border-border-color">{{ hexSeed }}</code>
              <button
                type="button"
                @click="copyToClipboard(hexSeed, 'hex seed')"
                class="p-2 text-text-secondary hover:text-text-primary transition-colors"
                aria-label="Copy hex seed"
              >
                <Copy class="w-5 h-5" />
              </button>
            </div>
          </div>

          <div class="rounded-button border border-border-color bg-bg-secondary p-3 space-y-3">
            <label for="filePassword" class="block text-sm font-medium text-text-primary">
              Export as encrypted file (recommended)
            </label>
            <p class="text-xs text-text-secondary">
              Encrypted with AES-256-GCM and scrypt. Use at least 16 characters.
              Compatible with Latch and updated XMSSential wallets.
            </p>
            <div class="flex gap-2">
              <input
                id="filePassword"
                name="filePassword"
                v-model="filePassword"
                type="password"
                placeholder="At least 16 characters"
                minlength="16"
                class="flex-1 bg-input-bg text-input-text rounded-button px-3 py-2 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border"
                @keydown.enter.prevent="openDownloadConfirm"
              />
              <button
                type="button"
                @click="openDownloadConfirm"
                :disabled="filePassword.length < 16 || isExporting"
                class="bg-bg-primary hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-button px-3 py-2 border border-border-color flex items-center gap-2 disabled:opacity-50"
              >
                <Download class="w-4 h-4" />
                {{ isExporting ? 'Encrypting…' : 'Download' }}
              </button>
            </div>
          </div>

          <div class="rounded-button border border-[var(--color-brand-warning)]/30 bg-[var(--color-brand-warning-soft)] p-3 flex items-start gap-2 text-sm text-[var(--color-brand-warning-hover)]">
            <AlertTriangle class="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span class="text-pretty">
              Confirming saves the address to your address book. <strong class="font-semibold">Discard</strong> throws away
              the address and all secrets — the wallet will be gone permanently.
            </span>
          </div>

          <div class="flex justify-end gap-3">
            <button
              type="button"
              @click="discardWallet"
              class="text-[var(--color-brand-danger)] hover:text-[var(--color-brand-danger-hover)] border border-[var(--color-brand-danger)]/30 hover:bg-[var(--color-brand-danger-soft)] rounded-button px-4 py-2 text-sm font-medium transition-colors"
            >
              Discard
            </button>
            <button
              type="button"
              @click="goToWallet"
              class="bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2 flex items-center gap-2 text-sm font-medium hover:bg-[var(--button-hover-bg)] transition-colors"
            >
              <Check class="w-4 h-4" />
              I've Saved the Details
            </button>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="showDownloadConfirm"
      class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
    >
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-text-primary">Confirm File Password</h2>
          <button
            type="button"
            @click="closeDownloadConfirm"
            class="p-2 text-text-secondary hover:text-text-primary"
            aria-label="Close"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <p class="text-text-secondary text-sm mb-4 text-pretty">
          Re-enter the file password. The encrypted wallet can only be opened with this
          exact password — there is no recovery if you mistype it.
        </p>
        <label for="confirmFilePassword" class="block text-sm font-medium text-text-primary mb-1">
          File password (again)
        </label>
        <input
          id="confirmFilePassword"
          name="confirmFilePassword"
          ref="confirmInputRef"
          v-model="confirmFilePassword"
          type="password"
          class="w-full bg-input-bg text-input-text rounded-button px-3 py-2 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border"
          @keydown.enter.prevent="confirmDownload"
          @keydown.escape="closeDownloadConfirm"
        />
        <p
          v-if="downloadConfirmError"
          class="mt-2 text-xs text-[var(--color-brand-danger)]"
        >
          {{ downloadConfirmError }}
        </p>
        <div class="mt-6 flex justify-end gap-3">
          <button
            type="button"
            @click="closeDownloadConfirm"
            class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-button px-4 py-2 text-sm font-medium border border-border-color transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="confirmDownload"
            :disabled="!confirmFilePassword || isExporting"
            class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2 text-sm font-medium flex items-center gap-2 disabled:opacity-50"
          >
            <Download class="w-4 h-4" />
            {{ isExporting ? 'Encrypting…' : 'Confirm & Download' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { PlusCircle, Loader, Copy, Wallet, X, AlertTriangle, Download, Check } from 'lucide-vue-next'
import { useToastStore } from '@/stores/toast'
import { useWalletStore } from '@/stores/wallet'
import Identicon from '@/components/Identicon.vue'
import { addressHexBody } from '@/helpers/identicon'
import { encryptWalletFile, downloadWalletFile } from '@/helpers/walletFile'

const router = useRouter()
const toastStore = useToastStore()
const walletStore = useWalletStore()

const walletTitle = ref('')
const isCreating = ref(false)
const walletCreated = ref(false)
const walletAddress = ref('')
const mnemonic = ref('')
const hexSeed = ref('')
const newWalletId = ref('')
const filePassword = ref('')
const isExporting = ref(false)
const showDownloadConfirm = ref(false)
const confirmFilePassword = ref('')
const downloadConfirmError = ref('')
const confirmInputRef = ref<HTMLInputElement | null>(null)

const identiconHex = computed(() => addressHexBody(walletAddress.value))

const clearSecrets = () => {
  mnemonic.value = ''
  hexSeed.value = ''
  filePassword.value = ''
  confirmFilePassword.value = ''
  downloadConfirmError.value = ''
  showDownloadConfirm.value = false
}

const openDownloadConfirm = async () => {
  if (!hexSeed.value || filePassword.value.length < 16 || isExporting.value) return
  confirmFilePassword.value = ''
  downloadConfirmError.value = ''
  showDownloadConfirm.value = true
  await nextTick()
  confirmInputRef.value?.focus()
}

const closeDownloadConfirm = () => {
  showDownloadConfirm.value = false
  confirmFilePassword.value = ''
  downloadConfirmError.value = ''
}

const confirmDownload = async () => {
  if (!confirmFilePassword.value || isExporting.value) return
  if (confirmFilePassword.value !== filePassword.value) {
    downloadConfirmError.value = "Passwords don't match. Please try again."
    return
  }
  await downloadEncryptedWallet()
}

const downloadEncryptedWallet = async () => {
  if (!hexSeed.value || !filePassword.value) return
  isExporting.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 0))
    const file = await encryptWalletFile(hexSeed.value, filePassword.value)
    const name = `zond-wallet-${walletAddress.value.slice(0, 8)}.json`
    downloadWalletFile(file, name)
    toastStore.showToast('Encrypted wallet file downloaded', 'success')
    filePassword.value = ''
    closeDownloadConfirm()
  } catch (err) {
    console.error('Wallet file export failed:', err)
    toastStore.showToast(
      err instanceof Error ? err.message : 'Wallet file export failed',
      'error'
    )
  } finally {
    isExporting.value = false
  }
}

const handleCreateWallet = () => {
  isCreating.value = true
  try {
    const { wallet, secrets } = walletStore.createWallet(walletTitle.value)
    walletAddress.value = wallet.address
    mnemonic.value = secrets.mnemonic
    hexSeed.value = secrets.hexSeed
    newWalletId.value = wallet.id
    walletCreated.value = true
  } catch (err) {
    console.error('Failed to create wallet:', err)
    toastStore.showToast(
      err instanceof Error ? err.message : 'Failed to create wallet',
      'error'
    )
  } finally {
    isCreating.value = false
  }
}

const copyToClipboard = async (text: string, label: string) => {
  try {
    await navigator.clipboard.writeText(text)
    toastStore.showToast(`${label} copied`, 'success')
  } catch (err) {
    console.error('Copy failed:', err)
    toastStore.showToast(`Failed to copy ${label}`, 'error')
  }
}

const discardWallet = () => {
  if (newWalletId.value) {
    walletStore.deleteWallet(newWalletId.value)
  }
  newWalletId.value = ''
  walletAddress.value = ''
  walletTitle.value = ''
  walletCreated.value = false
  clearSecrets()
  toastStore.showToast('Wallet discarded', 'info')
}

const goToWallet = () => {
  const id = newWalletId.value
  clearSecrets()
  walletCreated.value = false
  if (id) {
    router.push(`/wallet/${id}`)
  } else {
    router.push('/wallets')
  }
}

const handleBeforeUnload = () => {
  if (walletCreated.value && newWalletId.value) {
    walletStore.deleteWallet(newWalletId.value)
  }
}

onUnmounted(() => {
  clearSecrets()
  // If the user navigates away without explicitly confirming "I've Saved the Details",
  // treat it as a discard so a half-finished wallet is never persisted.
  handleBeforeUnload()
})
</script>
