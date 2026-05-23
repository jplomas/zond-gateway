<template>
  <div class="flex flex-col h-full">
    <div class="flex-1">
      <div class="flex items-start gap-4 mb-6">
        <Identicon :hex="identiconHex" :size="80" />
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <h1 class="text-2xl font-bold text-text-primary truncate">
              {{ wallet?.name || 'Unnamed Wallet' }}
            </h1>
            <button
              type="button"
              @click="openRenameModal"
              class="p-1 text-text-secondary hover:text-text-primary transition-colors"
              title="Rename wallet"
              aria-label="Rename wallet"
            >
              <Edit class="w-4 h-4" />
            </button>
          </div>
          <div class="flex items-center gap-2 mt-1">
            <p class="text-text-secondary text-sm font-mono break-all">{{ wallet?.address }}</p>
            <button
              type="button"
              @click="copyToClipboard(wallet?.address, 'address')"
              class="p-1 text-text-secondary hover:text-text-primary transition-colors"
              title="Copy address"
              aria-label="Copy address"
            >
              <Copy class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div class="bg-bg-secondary rounded-lg p-6 mb-6 border border-border-color">
        <h2 class="text-sm font-medium text-text-secondary mb-1 flex items-center gap-2">
          Balance
          <button
            type="button"
            @click="fetchWalletBalance(true)"
            :disabled="isBalanceLoading"
            class="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors"
            aria-label="Refresh balance"
          >
            <RefreshCw v-if="!isBalanceLoading" class="w-4 h-4" />
            <Loader v-else class="w-4 h-4 animate-spin" />
          </button>
        </h2>
        <p class="text-3xl font-bold text-text-primary">{{ walletDetails?.balance ?? '0.00' }} QRL</p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          @click="showQrCodeModal = true"
          class="bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary font-semibold py-2 px-4 rounded flex items-center gap-2 border border-border-color"
        >
          <QrCode class="w-5 h-5" />
          Receive
        </button>
        <button
          type="button"
          @click="navigateToSend"
          class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-semibold py-2 px-4 rounded flex items-center gap-2"
        >
          <Send class="w-5 h-5" />
          Send
        </button>
        <div class="ml-auto flex gap-2">
          <button
            type="button"
            @click="openRenameModal"
            class="bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary font-semibold py-2 px-4 rounded flex items-center gap-2 border border-border-color"
          >
            <Edit class="w-5 h-5" />
            Rename
          </button>
          <button
            type="button"
            @click="showDeleteModal = true"
            class="bg-bg-secondary hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 font-semibold py-2 px-4 rounded flex items-center gap-2 border border-border-color"
          >
            <Trash2 class="w-5 h-5" />
            Remove
          </button>
        </div>
      </div>
    </div>

    <div v-if="showRenameModal" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-text-primary">Rename Wallet</h2>
          <button type="button" @click="showRenameModal = false" class="p-2 text-text-secondary hover:text-text-primary" aria-label="Close">
            <X class="w-5 h-5" />
          </button>
        </div>
        <label for="wallet-name" class="block text-sm font-medium text-text-secondary mb-2">Wallet Name</label>
        <input
          id="wallet-name"
          name="wallet-name"
          ref="renameInputRef"
          v-model="newWalletName"
          type="text"
          class="w-full bg-input-bg text-input-text rounded-lg px-4 py-3 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border"
          @keydown.enter="renameWallet"
          @keydown.escape="showRenameModal = false"
        />
        <div class="mt-4 flex justify-end space-x-3">
          <button type="button" @click="showRenameModal = false" class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary font-semibold py-2 px-4 rounded border border-border-color">
            Cancel
          </button>
          <button type="button" @click="renameWallet" :disabled="!newWalletName.trim()" class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-semibold py-2 px-4 rounded disabled:opacity-50">
            Save
          </button>
        </div>
      </div>
    </div>

    <div v-if="showDeleteModal" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-text-primary">Remove Wallet</h2>
          <button type="button" @click="showDeleteModal = false" class="p-2 text-text-secondary hover:text-text-primary" aria-label="Close">
            <X class="w-5 h-5" />
          </button>
        </div>
        <p class="text-text-secondary mb-4">
          Removes the address from your address book. Has no on-chain effect.
        </p>
        <div class="flex justify-end space-x-3">
          <button type="button" @click="showDeleteModal = false" class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary font-semibold py-2 px-4 rounded border border-border-color">
            Cancel
          </button>
          <button type="button" @click="deleteWallet" class="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded">
            Remove
          </button>
        </div>
      </div>
    </div>

    <div v-if="showQrCodeModal" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-text-primary">Receive QRL</h2>
          <button type="button" @click="showQrCodeModal = false" class="p-2 text-text-secondary hover:text-text-primary" aria-label="Close">
            <X class="w-5 h-5" />
          </button>
        </div>
        <div class="flex justify-center mb-4">
          <div class="bg-white p-3 rounded-lg border border-border-color">
            <svg width="256" height="256" viewBox="0 0 21 21">
              <g v-html="qrCodeSvg"></g>
            </svg>
          </div>
        </div>
        <p class="text-center text-text-secondary text-sm break-all font-mono">{{ wallet?.address }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QRCode from 'qrcode'
import BigNumber from 'bignumber.js'
import {
  Edit,
  Copy,
  Send,
  X,
  RefreshCw,
  Loader,
  Trash2,
  QrCode,
} from 'lucide-vue-next'
import { useWalletStore } from '@/stores/wallet'
import { useToastStore } from '@/stores/toast'
import { useNetworkStore } from '@/stores/network'
import Identicon from '@/components/Identicon.vue'
import { addressHexBody } from '@/helpers/identicon'
import type { WalletItem } from '@/types/wallet'

const route = useRoute()
const router = useRouter()
const walletStore = useWalletStore()
const toastStore = useToastStore()
const networkStore = useNetworkStore()

const wallet = ref<WalletItem | null>(null)
const walletDetails = ref<WalletItem | null>(null)
const qrCodeSvg = ref('')
const showRenameModal = ref(false)
const showDeleteModal = ref(false)
const showQrCodeModal = ref(false)
const newWalletName = ref('')
const renameInputRef = ref<HTMLInputElement | null>(null)
const isBalanceLoading = ref(false)

const identiconHex = computed(() => addressHexBody(wallet.value?.address || ''))

const generateQrCode = async (address: string) => {
  try {
    const qrCode = await QRCode.toString(address, {
      type: 'svg',
      margin: 0,
      errorCorrectionLevel: 'M',
      color: { dark: '#000000', light: '#ffffff' },
    })
    qrCodeSvg.value = qrCode
      .replace(/<svg[^>]*>/, '')
      .replace(/<\/svg>/, '')
  } catch (err) {
    console.error('QR code generation failed:', err)
  }
}

const loadWalletDetails = () => {
  const walletId = route.params.walletId as string
  if (!walletId) {
    router.push('/wallets')
    return
  }
  const found = walletStore.getWallet(walletId)
  if (found) {
    wallet.value = found
    walletDetails.value = { ...found }
    generateQrCode(found.address)
  } else {
    router.push('/wallets')
  }
}

const openRenameModal = async () => {
  newWalletName.value = wallet.value?.name || ''
  showRenameModal.value = true
  await nextTick()
  renameInputRef.value?.focus()
}

const renameWallet = () => {
  if (!wallet.value || !newWalletName.value.trim()) return
  const name = newWalletName.value.trim()
  walletStore.updateWallet(wallet.value.id, { name })
  if (wallet.value) wallet.value.name = name
  if (walletDetails.value) walletDetails.value.name = name
  showRenameModal.value = false
}

const deleteWallet = () => {
  if (!wallet.value) return
  walletStore.deleteWallet(wallet.value.id)
  showDeleteModal.value = false
  router.push('/wallets')
}

const navigateToSend = () => router.push('/send')

const copyToClipboard = async (
  text: string | undefined,
  label: string
) => {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    toastStore.showToast(`${label} copied`, 'success')
  } catch (err) {
    console.error('Copy failed:', err)
    toastStore.showToast(`Failed to copy ${label}`, 'error')
  }
}

const fetchWalletBalance = async (force = false) => {
  if (!walletDetails.value?.address) return
  if (!force && !walletStore.shouldUpdateBalance(walletDetails.value.id, false)) return
  isBalanceLoading.value = true
  try {
    const api = networkStore.getApiUrl()
    const res = await fetch(`${api}/balance?address=${walletDetails.value.address}`)
    if (!res.ok) throw new Error(`Balance fetch failed (${res.status})`)
    const data = await res.json()
    const raw = data.balance ?? data.result ?? '0'
    const balanceQRL = new BigNumber(typeof raw === 'string' ? raw : String(raw))
      .dividedBy(1e9)
      .toNumber()
    walletDetails.value.balance = balanceQRL
    walletStore.updateWallet(walletDetails.value.id, { balance: balanceQRL })
    if (force) toastStore.showToast('Balance updated', 'success')
  } catch (err) {
    console.error('Balance fetch failed:', err)
    if (force) toastStore.showToast('Failed to fetch balance', 'error')
  } finally {
    isBalanceLoading.value = false
  }
}

watch(() => route.params.walletId, () => loadWalletDetails(), { immediate: true })
watch(() => walletStore.wallets, () => loadWalletDetails())

onMounted(() => {
  loadWalletDetails()
  if (walletDetails.value?.address) fetchWalletBalance(false)
})

watch(
  () => walletDetails.value?.address,
  address => {
    if (address) fetchWalletBalance(false)
  }
)
</script>
