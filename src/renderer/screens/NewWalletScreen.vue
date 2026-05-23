<template>
  <div class="max-w-xl mx-auto">
    <div class="bg-card-bg rounded-xl p-6 border border-border-color">
      <h2 class="text-xl font-semibold text-text-primary mb-6">Create New Wallet</h2>

      <form class="space-y-6" @submit.prevent="handleCreateWallet">
        <div>
          <label for="walletTitle" class="block text-sm font-medium text-text-secondary mb-2">
            Wallet Name (optional)
          </label>
          <input
            id="walletTitle"
            name="walletTitle"
            v-model="walletTitle"
            type="text"
            class="w-full bg-input-bg text-input-text rounded-lg px-4 py-3 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border"
            placeholder="New Wallet"
          />
          <p class="mt-1 text-sm text-text-secondary">
            Defaults to "New Wallet" if blank.
          </p>
        </div>

        <div class="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 p-4 text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2">
          <AlertTriangle class="w-5 h-5 mt-0.5 flex-shrink-0" />
          <span>
            This app does <strong>not</strong> store your seed or mnemonic. The address is
            added to your address book; the secrets are shown once for you to back up.
            Lose the backup and the wallet is gone.
          </span>
        </div>

        <button
          type="submit"
          :disabled="isCreating"
          class="w-full bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg px-4 py-3 flex items-center justify-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--button-hover-bg)] transition-colors"
        >
          <component :is="isCreating ? Loader : PlusCircle" class="w-5 h-5" :class="{ 'animate-spin': isCreating }" />
          {{ isCreating ? 'Creating...' : 'Create Wallet' }}
        </button>
      </form>
    </div>

    <div v-if="walletCreated" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-2xl w-full shadow-xl">
        <div class="flex justify-between items-center mb-6">
          <h2 class="text-xl font-semibold text-text-primary">Wallet Created — Back It Up</h2>
          <button
            type="button"
            @click="closeModal"
            class="p-2 text-text-secondary hover:text-text-primary transition-colors"
            aria-label="Close"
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

          <div class="rounded-lg border border-border-color bg-bg-secondary p-3 space-y-3">
            <label for="filePassword" class="block text-sm font-medium text-text-primary">
              Export as encrypted file (recommended)
            </label>
            <p class="text-xs text-text-secondary">
              Encrypted with AES-128-CTR via scrypt-derived key. Compatible with
              zond-stack wallet files.
            </p>
            <div class="flex gap-2">
              <input
                id="filePassword"
                name="filePassword"
                v-model="filePassword"
                type="password"
                placeholder="File password"
                class="flex-1 bg-input-bg text-input-text rounded-lg px-3 py-2 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border"
                @keydown.enter.prevent="handleDownloadWalletFile"
              />
              <button
                type="button"
                @click="handleDownloadWalletFile"
                :disabled="!filePassword || isExporting"
                class="bg-bg-primary hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-lg px-3 py-2 border border-border-color flex items-center gap-2 disabled:opacity-50"
              >
                <Download class="w-4 h-4" />
                {{ isExporting ? 'Encrypting…' : 'Download' }}
              </button>
            </div>
          </div>

          <div class="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-3 flex items-start gap-2 text-sm text-red-700 dark:text-red-300">
            <AlertTriangle class="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>Closing this dialog discards the secrets from memory. The app only retains the address.</span>
          </div>

          <div class="flex justify-end gap-3">
            <button
              type="button"
              @click="closeModal"
              class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-lg px-4 py-2 font-medium border border-border-color transition-colors"
            >
              I've Backed Up — Close
            </button>
            <button
              type="button"
              @click="goToWallet"
              class="bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg px-4 py-2 flex items-center gap-2 font-medium hover:bg-[var(--button-hover-bg)] transition-colors"
            >
              <Wallet class="w-5 h-5" />
              Open Wallet
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { PlusCircle, Loader, Copy, Wallet, X, AlertTriangle, Download } from 'lucide-vue-next'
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

const identiconHex = computed(() => addressHexBody(walletAddress.value))

const clearSecrets = () => {
  mnemonic.value = ''
  hexSeed.value = ''
  filePassword.value = ''
}

const handleDownloadWalletFile = async () => {
  if (!hexSeed.value || !filePassword.value) return
  isExporting.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 0))
    const file = encryptWalletFile(hexSeed.value, filePassword.value)
    const name = `zond-wallet-${walletAddress.value.slice(0, 8)}.json`
    downloadWalletFile(file, name)
    toastStore.showToast('Encrypted wallet file downloaded', 'success')
    filePassword.value = ''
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

const closeModal = () => {
  walletCreated.value = false
  clearSecrets()
}

const goToWallet = () => {
  clearSecrets()
  walletCreated.value = false
  if (newWalletId.value) {
    router.push(`/wallet/${newWalletId.value}`)
  } else {
    router.push('/wallets')
  }
}

onUnmounted(clearSecrets)
</script>
