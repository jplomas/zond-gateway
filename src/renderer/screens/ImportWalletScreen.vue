<template>
  <div class="max-w-xl mx-auto">
    <h1 class="text-3xl font-bold mb-2 text-text-primary">Add Wallet</h1>
    <p class="text-text-secondary mb-6 text-sm">
      Adds an address to your address book. Secrets are derived once to compute the
      address, then discarded — they are never written to disk.
    </p>

    <form class="space-y-6" @submit.prevent="importWallet">
      <div
        class="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors"
        :class="[
          hasFile
            ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/5'
            : 'border-border-color hover:border-[var(--accent-color)]',
        ]"
        @dragover.prevent
        @drop.prevent="handleFileDrop"
        @click="triggerFileInput"
      >
        <input
          ref="fileInput"
          type="file"
          name="walletFile"
          class="hidden"
          accept=".txt,.json"
          @change="handleFileSelect"
        />
        <Upload class="w-10 h-10 mx-auto mb-3 text-[var(--accent-color)]" />
        <p v-if="!hasFile" class="text-text-primary">Drop a wallet file or click to browse</p>
        <p v-else class="text-text-primary">File loaded: {{ fileName }}</p>
        <p v-if="!hasFile" class="text-xs text-text-secondary mt-1">Plain text mnemonic or hex seed (.txt/.json)</p>
        <button
          v-if="hasFile"
          type="button"
          @click.stop="clearFile"
          class="mt-3 text-sm text-[var(--accent-color)] hover:text-[var(--accent-color)]/80"
        >
          Clear
        </button>
      </div>

      <div class="relative" v-if="!hasFile">
        <div class="absolute inset-0 flex items-center">
          <div class="w-full border-t border-border-color"></div>
        </div>
        <div class="relative flex justify-center text-sm">
          <span class="px-2 bg-bg-primary text-text-secondary">or paste</span>
        </div>
      </div>

      <div v-if="!hasFile">
        <label for="walletInput" class="block text-sm font-medium text-text-primary mb-2">
          Hex seed (102 chars), mnemonic, or address (Q + 40 hex)
        </label>
        <textarea
          id="walletInput"
          name="walletInput"
          v-model="walletInput"
          class="w-full h-28 p-3 rounded-lg border border-border-color bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] font-mono text-sm"
          placeholder="Q01ab… or 0x… or a mnemonic phrase"
        ></textarea>
        <p v-if="addressOnly" class="mt-2 text-xs text-text-secondary flex items-start gap-1">
          <Eye class="w-3.5 h-3.5 mt-0.5" />
          <span>Address-only — watch this wallet, but you'll need the secret elsewhere to sign.</span>
        </p>
      </div>

      <div>
        <label for="walletName" class="block text-sm font-medium text-text-primary mb-2">
          Wallet Name (optional)
        </label>
        <input
          id="walletName"
          name="walletName"
          v-model="walletName"
          type="text"
          class="w-full p-3 rounded-lg border border-border-color bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
          placeholder="My Wallet"
        />
      </div>

      <button
        type="submit"
        :disabled="!canSubmit || isLoading"
        class="w-full py-3 px-4 bg-[var(--accent-color)] text-[var(--button-primary-text)] rounded-lg hover:bg-[var(--button-hover-bg)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        <Loader v-if="isLoading" class="w-5 h-5 animate-spin" />
        {{ isLoading ? 'Adding...' : 'Add Wallet' }}
      </button>
    </form>

    <div v-if="error" class="mt-4 p-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg text-sm">
      {{ error }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Upload, Loader, Eye } from 'lucide-vue-next'
import { useWalletStore } from '@/stores/wallet'
import { useToastStore } from '@/stores/toast'

const router = useRouter()
const walletStore = useWalletStore()
const toastStore = useToastStore()

const fileInput = ref<HTMLInputElement | null>(null)
const walletInput = ref('')
const walletName = ref('')
const error = ref('')
const isLoading = ref(false)
const hasFile = ref(false)
const fileName = ref('')

const trimmed = computed(() => walletInput.value.trim())

const looksLikeAddress = (value: string): boolean =>
  /^Q[0-9a-fA-F]{40}$/.test(value.trim())

const looksLikeHexSeed = (value: string): boolean => {
  const stripped = value.replace(/^0x/i, '').replace(/\s+/g, '')
  return /^[0-9a-fA-F]{102}$/.test(stripped)
}

const looksLikeMnemonic = (value: string): boolean => {
  const words = value.trim().split(/\s+/).filter(Boolean)
  return words.length >= 12 && words.every(word => /^[a-zA-Z]+$/.test(word))
}

const addressOnly = computed(() => looksLikeAddress(trimmed.value))

const canSubmit = computed(() => {
  const value = trimmed.value
  return Boolean(
    value &&
      (looksLikeAddress(value) ||
        looksLikeHexSeed(value) ||
        looksLikeMnemonic(value))
  )
})

const triggerFileInput = () => fileInput.value?.click()

const handleFileDrop = (e: DragEvent) => {
  const file = e.dataTransfer?.files[0]
  if (file) readFile(file)
}

const handleFileSelect = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (file) readFile(file)
}

const clearFile = () => {
  hasFile.value = false
  fileName.value = ''
  walletInput.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

const readFile = async (file: File) => {
  try {
    const content = await file.text()
    fileName.value = file.name
    hasFile.value = true
    walletInput.value = content.trim()
  } catch (err) {
    console.error('File read failed:', err)
    error.value = err instanceof Error ? err.message : 'Failed to read file'
  }
}

const clearSecrets = () => {
  walletInput.value = ''
}

const importWallet = () => {
  error.value = ''
  isLoading.value = true
  try {
    const value = trimmed.value
    let walletId: string
    if (looksLikeAddress(value)) {
      const wallet = walletStore.addWatchAddress(value, walletName.value)
      walletId = wallet.id
      toastStore.showToast('Address added', 'success')
    } else if (looksLikeHexSeed(value)) {
      const { wallet } = walletStore.importFromHexSeed(value, walletName.value)
      walletId = wallet.id
      toastStore.showToast('Wallet added (secret discarded)', 'success')
    } else if (looksLikeMnemonic(value)) {
      const { wallet } = walletStore.importFromMnemonic(value, walletName.value)
      walletId = wallet.id
      toastStore.showToast('Wallet added (secret discarded)', 'success')
    } else {
      throw new Error('Input is not a valid address, hex seed, or mnemonic')
    }
    clearSecrets()
    router.push(`/wallet/${walletId}`)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to add wallet'
  } finally {
    isLoading.value = false
  }
}

onUnmounted(clearSecrets)
</script>
