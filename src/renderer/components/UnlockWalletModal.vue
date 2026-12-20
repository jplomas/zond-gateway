<template>
  <div
    v-if="modelValue"
    class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto"
    @click.self="close"
  >
    <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-lg w-full shadow-card">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-semibold text-text-primary">Choose how to sign</h2>
        <button
          type="button"
          @click="close"
          class="p-2 text-text-secondary hover:text-text-primary transition-colors"
          aria-label="Close"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <p class="text-sm text-text-secondary mb-4">
        Use Latch on an offline phone to keep private keys off this device, or
        choose another signing method. Change the default in Settings.
      </p>

      <div class="grid grid-cols-2 gap-2 mb-5">
        <button
          v-for="opt in modes"
          :key="opt.value"
          type="button"
          @click="mode = opt.value"
          class="rounded-button border px-3 py-2 text-sm flex items-center gap-2 transition-colors"
          :class="[
            mode === opt.value
              ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/10 text-text-primary'
              : 'border-border-color text-text-secondary hover:text-text-primary hover:border-[var(--accent-color)]/50',
          ]"
        >
          <component :is="opt.icon" class="w-4 h-4" />
          {{ opt.label }}
        </button>
      </div>

      <div v-if="mode === 'paste'" class="space-y-3">
        <label for="secret" class="block text-sm font-medium text-text-secondary">
          Mnemonic or hex seed
        </label>
        <textarea
          id="secret"
          name="secret"
          v-model="secret"
          class="w-full h-28 p-3 rounded-button border border-border-color bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] font-mono text-sm"
          placeholder="0x… or a mnemonic phrase"
          autocomplete="off"
          spellcheck="false"
        ></textarea>
        <p v-if="addressMismatch" class="text-xs text-red-600 dark:text-red-400">
          The secret derives a different address than {{ expectedShort }}.
        </p>
      </div>

      <div v-else-if="mode === 'file'" class="space-y-3">
        <label class="block text-sm font-medium text-text-secondary">Encrypted wallet file</label>
        <div
          class="border-2 border-dashed rounded-button p-4 text-center cursor-pointer transition-colors"
          :class="[
            fileLoaded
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
            @change="handleFileSelect"
          />
          <p v-if="!fileLoaded" class="text-sm text-text-primary">Drop an encrypted wallet or Web3 Wallet backup, or click to browse</p>
          <p v-else class="text-sm text-text-primary">Loaded: {{ fileName }}</p>
        </div>
        <label for="filePassword" class="block text-sm font-medium text-text-secondary">
          {{ fileContent && 'keystores' in fileContent ? 'Original Web3 Wallet password' : 'File password' }}
        </label>
        <input
          id="filePassword"
          name="filePassword"
          v-model="filePassword"
          type="password"
          class="w-full p-3 rounded-button border border-border-color bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
          @keydown.enter.prevent="confirmFile"
        />
      </div>

      <div v-else-if="mode === 'ledger'" class="space-y-3">
        <div class="rounded-button border border-border-color bg-bg-secondary p-4 text-sm text-text-secondary">
          Ledger support is in progress. The app will speak to the device over WebUSB once
          the QRL ML-DSA-87 app ships.
        </div>
      </div>

      <div v-else-if="mode === 'airgap'" class="space-y-3">
        <div class="rounded-button border border-border-color bg-bg-secondary p-4 text-sm text-text-secondary">
          Sign on an airgapped phone. After you review the transaction, the desktop shows it as
          QR codes for your phone's offline signer to scan and sign. You then scan the signed
          transaction back here to broadcast it — your seed never leaves the phone.
        </div>
      </div>

      <div v-if="error" class="mt-3 p-2 rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm">
        {{ error }}
      </div>

      <div class="mt-6 flex justify-end gap-3">
        <button
          type="button"
          @click="close"
          class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-button px-4 py-2 font-medium border border-border-color transition-colors"
        >
          Cancel
        </button>
        <button
          v-if="mode === 'paste'"
          type="button"
          @click="confirmPaste"
          :disabled="!secret.trim()"
          class="bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2 flex items-center gap-2 font-medium hover:bg-[var(--button-hover-bg)] disabled:opacity-50 transition-colors"
        >
          <Unlock class="w-4 h-4" />
          Unlock
        </button>
        <button
          v-else-if="mode === 'file'"
          type="button"
          @click="confirmFile"
          :disabled="!fileLoaded || !filePassword || isDecrypting"
          class="bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2 flex items-center gap-2 font-medium hover:bg-[var(--button-hover-bg)] disabled:opacity-50 transition-colors"
        >
          <Unlock class="w-4 h-4" />
          {{ isDecrypting ? 'Decrypting…' : 'Decrypt & Unlock' }}
        </button>
        <button
          v-else-if="mode === 'airgap'"
          type="button"
          @click="confirmAirgap"
          class="bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2 flex items-center gap-2 font-medium hover:bg-[var(--button-hover-bg)] transition-colors"
        >
          <QrCode class="w-4 h-4" />
          Use offline phone (Latch)
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch, type Component } from 'vue'
import { X, Unlock, Clipboard, FileKey, Usb, QrCode } from '@lucide/vue'
import { newWalletFromExtendedSeed } from '@theqrl/wallet.js'
import { walletFromSecret } from '@/helpers/signer'
import { addressMatches, shortenAddress } from '@/helpers/address'
import { parseWalletFile, decryptWalletFile, MAX_BACKUP_BYTES, type ParsedWalletFile } from '@/helpers/walletFile'
import type { Signer } from '@/helpers/signers'

type Mode = 'paste' | 'file' | 'ledger' | 'airgap'

const props = defineProps<{
  modelValue: boolean
  expectedAddress: string
  // The method to open on: the wallet's last used signer, or the default.
  preferredSigner: Signer
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'unlocked', payload: { address: string; hexSeed: string; signer: Signer }): void
  (e: 'airgap'): void
}>()

const mode = ref<Mode>(props.preferredSigner)
const secret = ref('')
const error = ref('')
const addressMismatch = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
const fileLoaded = ref(false)
const fileName = ref('')
const fileContent = ref<ParsedWalletFile | null>(null)
const filePassword = ref('')
const isDecrypting = ref(false)


const expectedShort = computed(() => shortenAddress(props.expectedAddress))

// The complete validated seed-derived address must match the selected wallet.
const acceptDerived = (derived: string): boolean => {
  if (!props.expectedAddress) return true
  return addressMatches(props.expectedAddress, derived)
}

const modes: { value: Mode; label: string; icon: Component }[] = [
  { value: 'airgap', label: 'Offline phone (Latch)', icon: QrCode },
  { value: 'paste', label: 'Paste secret', icon: Clipboard },
  { value: 'file', label: 'Wallet file', icon: FileKey },
  { value: 'ledger', label: 'Ledger', icon: Usb },
]

const clearSecret = () => {
  secret.value = ''
  error.value = ''
  addressMismatch.value = false
  filePassword.value = ''
  fileContent.value = null
  fileLoaded.value = false
  fileName.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

const triggerFileInput = () => fileInput.value?.click()

const handleFileDrop = (e: DragEvent) => {
  const file = e.dataTransfer?.files[0]
  if (file) readFile(file)
}

const handleFileSelect = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (file) readFile(file)
}

const readFile = async (file: File) => {
  if (isDecrypting.value) return
  filePassword.value = ''
  error.value = ''
  try {
    fileContent.value = null
    fileLoaded.value = false
    if (file.size > MAX_BACKUP_BYTES) throw Error('Wallet file too large')
    fileContent.value = parseWalletFile(await file.text(), props.expectedAddress)
    fileName.value = file.name
    fileLoaded.value = true
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not read wallet file'
  }
}

const confirmFile = async () => {
  if (isDecrypting.value || !fileContent.value || !filePassword.value) return
  error.value = ''
  addressMismatch.value = false
  isDecrypting.value = true
  try {
    const selected = fileContent.value
    const hexSeed = await decryptWalletFile(selected, filePassword.value)
    if (fileContent.value !== selected) return
    const derived = newWalletFromExtendedSeed(hexSeed).getAddressStr()
    if (!acceptDerived(derived)) {
      addressMismatch.value = true
      return
    }
    emit('unlocked', { address: derived, hexSeed, signer: 'file' })
    clearSecret()
    emit('update:modelValue', false)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to decrypt file'
  } finally {
    isDecrypting.value = false
  }
}

const confirmAirgap = () => {
  // No secret is held on the desktop for this path — the phone signs. Just
  // hand control to the send screen's airgap workflow.
  emit('airgap')
  emit('update:modelValue', false)
}

const close = () => {
  emit('update:modelValue', false)
}

watch(
  () => props.modelValue,
  open => {
    if (!open) clearSecret()
    mode.value = props.preferredSigner
  }
)

const confirmPaste = () => {
  error.value = ''
  addressMismatch.value = false
  try {
    const instance = walletFromSecret(secret.value)
    const derived = instance.getAddressStr()
    if (!acceptDerived(derived)) {
      addressMismatch.value = true
      return
    }
    const hexSeed = instance.getHexExtendedSeed()
    emit('unlocked', { address: derived, hexSeed, signer: 'paste' })
    clearSecret()
    emit('update:modelValue', false)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to read secret'
  }
}

onUnmounted(clearSecret)
</script>
