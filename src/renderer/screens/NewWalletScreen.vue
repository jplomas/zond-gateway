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

    <div v-if="walletCreated" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-start justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-2xl w-full shadow-card my-auto">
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
          <div class="rounded-button border border-[var(--color-brand-warning)]/30 bg-[var(--color-brand-warning-soft)] p-3 flex items-start gap-2 text-sm text-[var(--color-brand-warning-hover)]">
            <ShieldAlert class="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div class="space-y-1.5 text-pretty">
              <p class="font-semibold">Only you hold this wallet. Nobody can recover it for you.</p>
              <p>
                There is no account, company or reset link behind a crypto wallet. Whoever has the mnemonic or
                hex seed controls the funds, and if every copy is lost the funds are lost permanently. This app
                does not keep these secrets once you leave this screen.
              </p>
              <p>
                Before you continue, make at least two backups and keep them in separate places — for example
                the mnemonic written on paper, plus an encrypted file or a copy on an offline Latch phone.
                Never share them or store them unencrypted online.
              </p>
            </div>
          </div>

          <div class="flex items-center gap-4">
            <Identicon :hex="identiconHex" :size="64" />
            <div class="min-w-0 flex-1">
              <p class="text-sm text-text-secondary">Address</p>
              <AddressGrid :address="walletAddress" class="mt-1 text-sm text-text-primary" />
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
              Encrypted backup (recommended)
            </label>
            <p class="text-xs text-text-secondary text-pretty">
              Encrypted with AES-256-GCM and scrypt. Use at least 16 characters. Download it as a file
              (it can be imported into Zond Gateway or Latch), or show it as QR codes to import straight
              into Latch on an offline phone. The backup is useless without this password — there is no
              way to reset it.
            </p>
            <div class="flex flex-wrap gap-2">
              <input
                id="filePassword"
                name="filePassword"
                ref="filePasswordRef"
                v-model="filePassword"
                type="password"
                placeholder="At least 16 characters"
                minlength="16"
                class="flex-1 min-w-48 bg-input-bg text-input-text rounded-button px-3 py-2 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border"
                @keydown.enter.prevent="openExportConfirm('download')"
              />
              <button
                type="button"
                @click="openExportConfirm('download')"
                :disabled="isExporting"
                class="bg-bg-primary hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-button px-3 py-2 border border-border-color flex items-center gap-2 disabled:opacity-50"
              >
                <Download class="w-4 h-4" />
                {{ isExporting && exportAction === 'download' ? 'Encrypting…' : 'Download' }}
              </button>
              <button
                type="button"
                @click="openExportConfirm('qr')"
                :disabled="isExporting"
                class="bg-bg-primary hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-button px-3 py-2 border border-border-color flex items-center gap-2 disabled:opacity-50"
              >
                <QrCode class="w-4 h-4" />
                {{ isExporting && exportAction === 'qr' ? 'Encrypting…' : 'Show QR for Latch' }}
              </button>
            </div>
            <p v-if="passwordHint" class="text-xs text-[var(--color-brand-danger)]" role="alert">
              {{ passwordHint }}
            </p>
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
          <h2 class="text-xl font-semibold text-text-primary">Confirm Backup Password</h2>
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
          Re-enter the backup password. The encrypted wallet can only be opened with this
          exact password — there is no recovery if you mistype or forget it.
        </p>
        <label for="confirmFilePassword" class="block text-sm font-medium text-text-primary mb-1">
          Backup password (again)
        </label>
        <input
          id="confirmFilePassword"
          name="confirmFilePassword"
          ref="confirmInputRef"
          v-model="confirmFilePassword"
          type="password"
          class="w-full bg-input-bg text-input-text rounded-button px-3 py-2 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border"
          @keydown.enter.prevent="confirmExport"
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
            @click="confirmExport"
            :disabled="!confirmFilePassword || isExporting"
            class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2 text-sm font-medium flex items-center gap-2 disabled:opacity-50"
          >
            <component :is="exportAction === 'qr' ? QrCode : Download" class="w-4 h-4" />
            {{ isExporting ? 'Encrypting…' : exportAction === 'qr' ? 'Confirm & Show QR' : 'Confirm & Download' }}
          </button>
        </div>
      </div>
    </div>

    <div
      v-if="latchFrames.length"
      class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-[60] flex items-start justify-center p-4 overflow-auto"
    >
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card my-auto">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-text-primary">Import into Latch</h2>
          <button
            type="button"
            @click="closeLatchQr"
            class="p-2 text-text-secondary hover:text-text-primary"
            aria-label="Close"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <ol class="list-decimal pl-5 mb-4 space-y-1 text-sm text-text-secondary text-pretty">
          <li>On the offline phone, unlock Latch and choose <strong class="font-semibold text-text-primary">Import wallet</strong> → <strong class="font-semibold text-text-primary">Scan wallet QR</strong>.</li>
          <li>Hold the phone up to {{ latchFrames.length > 1 ? 'these codes until every frame is read' : 'this code' }}.</li>
          <li>Enter the backup password you just set, then check the address Latch shows matches the one below, group by group.</li>
        </ol>
        <QrFrames :codes="latchFrames" alt="Encrypted wallet QR code for Latch" />
        <div class="mt-4 flex justify-center">
          <AddressGrid :address="walletAddress" class="text-xs text-text-primary" />
        </div>
        <p class="mt-3 text-xs text-text-secondary text-pretty">
          These codes contain the wallet encrypted with your backup password. A copy on Latch is one backup —
          keep another, such as the written mnemonic, somewhere separate in case the phone is lost or reset.
        </p>
        <div class="mt-5 flex justify-end">
          <button
            type="button"
            @click="closeLatchQr"
            class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2 text-sm font-medium"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { PlusCircle, Loader, Copy, X, AlertTriangle, Download, Check, QrCode, ShieldAlert } from 'lucide-vue-next'
import QRCode from 'qrcode'
import { useToastStore } from '@/stores/toast'
import { useWalletStore } from '@/stores/wallet'
import Identicon from '@/components/Identicon.vue'
import AddressGrid from '@/components/AddressGrid.vue'
import { addressHexBody } from '@/helpers/identicon'
import QrFrames from '@/components/QrFrames.vue'
import { encryptWalletFile, downloadWalletFile } from '@/helpers/walletFile'
import { encodeMessage } from '@/utils/latch/protocol.js'
import type { QrFrame } from '@/utils/qr'

type ExportAction = 'download' | 'qr'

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
const exportAction = ref<ExportAction>('download')
const latchFrames = ref<QrFrame[]>([])
const filePasswordRef = ref<HTMLInputElement | null>(null)
const passwordHint = ref('')
// Identifies the export in progress. Cancelling, discarding or leaving the
// screen moves it on, and an export that finishes afterwards is thrown away.
let exportAttempt = 0

const identiconHex = computed(() => addressHexBody(walletAddress.value))

const clearSecrets = () => {
  mnemonic.value = ''
  hexSeed.value = ''
  filePassword.value = ''
  confirmFilePassword.value = ''
  downloadConfirmError.value = ''
  showDownloadConfirm.value = false
  latchFrames.value = []
  passwordHint.value = ''
  exportAttempt++
}

const openExportConfirm = async (action: ExportAction) => {
  if (!hexSeed.value || isExporting.value) return
  exportAction.value = action
  // The buttons stay enabled so a click always explains what is missing.
  if (filePassword.value.length < 16) {
    passwordHint.value = `Set a backup password of at least 16 characters first, then ${
      action === 'qr' ? 'show the QR for Latch' : 'download the file'
    }.`
    filePasswordRef.value?.focus()
    return
  }
  passwordHint.value = ''
  confirmFilePassword.value = ''
  downloadConfirmError.value = ''
  showDownloadConfirm.value = true
  await nextTick()
  confirmInputRef.value?.focus()
}

const hideDownloadConfirm = () => {
  showDownloadConfirm.value = false
  confirmFilePassword.value = ''
  downloadConfirmError.value = ''
}

// Cancel / close: also abandons an export that is still encrypting.
const closeDownloadConfirm = () => {
  exportAttempt++
  hideDownloadConfirm()
}

const confirmExport = async () => {
  if (!confirmFilePassword.value || isExporting.value) return
  if (confirmFilePassword.value !== filePassword.value) {
    downloadConfirmError.value = "Passwords don't match. Please try again."
    return
  }
  if (exportAction.value === 'qr') await showLatchQr()
  else await downloadEncryptedWallet()
}

// Latch's "Scan wallet QR" import expects its own wallet-backup message: the
// same password-sealed envelope as the file export, sent as airgap-v1 frames.
const showLatchQr = async () => {
  // Everything the export uses is captured before the first await.
  const attempt = ++exportAttempt
  const walletId = newWalletId.value
  const seed = hexSeed.value
  const password = filePassword.value
  if (!seed || !password) return
  const current = () => attempt === exportAttempt && walletId === newWalletId.value
  isExporting.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 0))
    const wallet = await encryptWalletFile(seed, password)
    const strings: string[] = await encodeMessage({ type: 'qrl-encrypted-wallet', version: 1, wallet })
    const frames = await Promise.all(
      strings.map(async (text, i) => ({
        dataUrl: await QRCode.toDataURL(text, { errorCorrectionLevel: 'M', margin: 4, width: 640 }),
        page: i + 1,
        totalPages: strings.length,
      }))
    )
    // Cancelled, discarded or replaced by another wallet while encrypting.
    if (!current()) return
    latchFrames.value = frames
    filePassword.value = ''
    hideDownloadConfirm()
  } catch (err) {
    if (!current()) return
    console.error('Latch QR export failed:', err)
    toastStore.showToast(
      err instanceof Error ? err.message : 'Latch QR export failed',
      'error'
    )
  } finally {
    isExporting.value = false
  }
}

const closeLatchQr = () => {
  latchFrames.value = []
}

const downloadEncryptedWallet = async () => {
  const attempt = ++exportAttempt
  const walletId = newWalletId.value
  const seed = hexSeed.value
  const password = filePassword.value
  const name = `zond-wallet-${walletAddress.value.slice(0, 8)}.json`
  if (!seed || !password) return
  const current = () => attempt === exportAttempt && walletId === newWalletId.value
  isExporting.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 0))
    const file = await encryptWalletFile(seed, password)
    if (!current()) return
    downloadWalletFile(file, name)
    toastStore.showToast('Encrypted wallet file downloaded', 'success')
    filePassword.value = ''
    hideDownloadConfirm()
  } catch (err) {
    if (!current()) return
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
