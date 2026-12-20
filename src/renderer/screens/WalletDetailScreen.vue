<template>
  <div class="flex flex-col h-full">
    <div class="flex-1">
      <div class="group flex items-start gap-4 mb-8">
        <Identicon :hex="identiconHex" :size="72" />
        <!-- qrCodeSvg is generated locally from the wallet address -->
        <button
          v-if="settingsStore.showWalletQrCode && qrCodeSvg"
          type="button"
          @click="showQrCodeModal = true"
          class="order-last shrink-0 size-[88px] bg-white p-1.5 rounded-button border border-border-color hover:border-[var(--accent-color)] transition-colors [&>svg]:size-full"
          title="Show address QR code"
          aria-label="Show address QR code"
          v-html="qrCodeSvg"
        ></button>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <h1 class="text-2xl font-semibold tracking-tight text-text-primary truncate text-balance">
              {{ wallet?.name || 'Unnamed Wallet' }}
            </h1>
            <WatchBadge v-if="wallet?.watchOnly" />
            <button
              type="button"
              @click="openRenameModal"
              class="p-1 text-text-secondary hover:text-text-primary transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
              title="Rename wallet"
              aria-label="Rename wallet"
            >
              <Edit class="w-4 h-4" />
            </button>
          </div>
          <div class="flex items-start gap-1.5 mt-1">
            <AddressGrid :address="wallet?.address" wide class="text-text-secondary text-xs" />
            <button
              type="button"
              @click="copyToClipboard(toChecksumQAddress(wallet?.address), 'address')"
              class="p-1 text-text-secondary hover:text-text-primary transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 shrink-0"
              title="Copy address"
              aria-label="Copy address"
            >
              <Copy class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div class="bg-bg-secondary rounded-card p-6 mb-6 border border-border-color">
        <h2 class="text-sm font-medium text-text-secondary mb-1 flex items-center gap-2">
          Balance
          <button
            type="button"
            @click="fetchWalletBalance(true)"
            :disabled="isBalanceLoading"
            class="p-1 hover:bg-[var(--nav-hover-bg)] rounded-button transition-colors"
            aria-label="Refresh balance"
          >
            <RefreshCw v-if="!isBalanceLoading" class="w-4 h-4" />
            <Loader v-else class="w-4 h-4 animate-spin" />
          </button>
        </h2>
        <p class="text-3xl font-semibold tracking-tight text-text-primary tabular-nums">{{ walletDetails?.balance ?? '0.00' }} <span class="text-text-secondary text-xl font-medium">QRL</span></p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="navigateToSend"
          class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-medium text-sm py-2 px-4 rounded-button flex items-center gap-2"
        >
          <Send class="w-4 h-4" />
          Send
        </button>
        <RouterLink v-if="wallet" :to="{ name: 'send', query: { walletId: wallet.id, assets: '1' } }"
          class="bg-bg-secondary font-medium text-sm py-2 px-4 rounded-button border border-border-color">
          Tokens &amp; NFTs
        </RouterLink>
        <button
          type="button"
          @click="showQrCodeModal = true"
          class="bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary font-medium text-sm py-2 px-4 rounded-button flex items-center gap-2 border border-border-color"
        >
          <QrCode class="w-4 h-4" />
          Receive
        </button>
        <div class="ml-auto flex gap-2">
          <button
            type="button"
            @click="openRenameModal"
            class="text-text-secondary hover:text-text-primary font-medium text-sm py-2 px-3 rounded-button flex items-center gap-2"
          >
            <Edit class="w-4 h-4" />
            Rename
          </button>
          <button
            type="button"
            @click="showDeleteModal = true"
            class="text-[var(--color-brand-danger)] hover:text-[var(--color-brand-danger-hover)] font-medium text-sm py-2 px-3 rounded-button flex items-center gap-2"
          >
            <Trash2 class="w-4 h-4" />
            Remove
          </button>
        </div>
      </div>

      <section class="mt-10">
        <h2 class="text-sm font-medium uppercase tracking-wide text-text-secondary mb-3">Activity</h2>

        <div v-if="walletTransactions.length === 0" class="rounded-card p-8 text-center border border-border-color">
          <p class="text-text-secondary text-sm">No transactions for this wallet yet.</p>
        </div>

        <div v-else class="rounded-card border border-border-color overflow-hidden">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-text-secondary text-xs font-medium uppercase tracking-wide">
                <th class="text-left py-3 px-4 font-medium">Type</th>
                <th class="text-left py-3 px-4 font-medium">Date</th>
                <th class="text-left py-3 px-4 font-medium">Counterparty</th>
                <th class="text-right py-3 px-4 font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="tx in walletTransactions"
                :key="tx.hash"
                class="border-t border-border-color/70 hover:bg-[var(--nav-hover-bg)] transition-colors cursor-pointer"
                @click="openTxDetails(tx)"
              >
                <td class="py-3 px-4">
                  <span class="inline-flex items-center gap-2">
                    <span
                      :class="[
                        'inline-flex items-center justify-center w-6 h-6 rounded-full',
                        tx.direction === 'receive'
                          ? 'bg-[var(--color-brand-success-soft)] text-[var(--color-brand-success)]'
                          : 'bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)]',
                      ]"
                    >
                      <component :is="tx.direction === 'receive' ? ArrowDownLeft : ArrowUpRight" class="w-3.5 h-3.5" />
                    </span>
                    <span class="text-text-primary font-medium capitalize">{{ tx.direction }}</span>
                    <span
                      v-if="tx.status === 'pending'"
                      class="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-[var(--color-brand-warning-hover)]"
                    >
                      <Loader class="w-3 h-3 animate-spin" />
                      Pending
                    </span>
                    <span
                      v-else-if="tx.status === 'failed'"
                      class="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-[var(--color-brand-danger)]"
                    >
                      Failed
                    </span>
                  </span>
                </td>
                <td class="py-3 px-4 text-text-secondary tabular-nums whitespace-nowrap">
                  {{ formatDate(tx.timestamp) }}
                </td>
                <td class="py-3 px-4 text-text-secondary font-mono text-xs tracking-tight">
                  {{ shortenAddress(tx.counterparty, 16) }}
                </td>
                <td
                  class="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap"
                  :class="tx.direction === 'receive' ? 'text-[var(--color-brand-success)]' : 'text-text-primary'"
                >
                  {{ tx.direction === 'receive' ? '+' : '−' }}{{ tx.amount }}
                  <span class="text-text-secondary text-xs font-medium">QRL</span>
                  <div v-if="tx.asset" class="text-xs whitespace-normal break-all">{{ tx.asset.description }}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <div v-if="showRenameModal" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card">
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
          class="w-full bg-input-bg text-input-text rounded-button px-4 py-3 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border"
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
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card">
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
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-text-primary">Receive QRL</h2>
          <button type="button" @click="showQrCodeModal = false" class="p-2 text-text-secondary hover:text-text-primary" aria-label="Close">
            <X class="w-5 h-5" />
          </button>
        </div>
        <p v-if="!qrCodeSvg" class="text-sm text-[var(--color-brand-danger)]">A valid 64-byte QRL address is required.</p>
        <template v-else>
          <div class="flex justify-center mb-4">
            <!-- qrCodeSvg is generated locally from the wallet address -->
            <div class="bg-white p-3 rounded-button border border-border-color w-[280px] h-[280px]" v-html="qrCodeSvg"></div>
          </div>
          <div class="flex justify-center">
            <AddressGrid :address="wallet?.address" class="text-text-secondary text-sm" />
          </div>
        </template>
      </div>
    </div>

    <TransactionDetailsModal
      v-model="showTxDetails"
      :tx="selectedTx"
      :perspective-address="wallet?.address"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QRCode from 'qrcode'
import {
  Edit,
  Copy,
  Send,
  X,
  RefreshCw,
  Loader,
  Trash2,
  QrCode,
  ArrowDownLeft,
  ArrowUpRight,
} from '@lucide/vue'
import { useWalletStore } from '@/stores/wallet'
import { useToastStore } from '@/stores/toast'
import { useSettingsStore } from '@/stores/settings'
import { useNetworkStore } from '@/stores/network'
import { useTransactionsStore, type TxRecord } from '@/stores/transactions'
import Identicon from '@/components/Identicon.vue'
import WatchBadge from '@/components/WatchBadge.vue'
import TransactionDetailsModal from '@/components/TransactionDetailsModal.vue'
import { addressHexBody } from '@/helpers/identicon'
import { getBalance } from '@/helpers/rpc'
import AddressGrid from '@/components/AddressGrid.vue'
import { shortenAddress, toChecksumQAddress, toQAddress } from '@/helpers/address'
import type { WalletItem } from '@/types/wallet'

const route = useRoute()
const router = useRouter()
const walletStore = useWalletStore()
const toastStore = useToastStore()
const settingsStore = useSettingsStore()
const networkStore = useNetworkStore()
const txStore = useTransactionsStore()

const wallet = ref<WalletItem | null>(null)
const walletDetails = ref<WalletItem | null>(null)
const qrCodeSvg = ref('')
const showRenameModal = ref(false)
const showDeleteModal = ref(false)
const showQrCodeModal = ref(false)
const newWalletName = ref('')
const renameInputRef = ref<HTMLInputElement | null>(null)
const isBalanceLoading = ref(false)
const showTxDetails = ref(false)
const selectedTx = ref<TxRecord | null>(null)

const openTxDetails = (tx: TxRecord) => {
  selectedTx.value = tx
  showTxDetails.value = true
}

const identiconHex = computed(() => addressHexBody(wallet.value?.address || ''))

const walletTransactions = computed(() => {
  const address = wallet.value?.address?.toLowerCase()
  if (!address) return []
  return txStore.transactions
    .filter(tx =>
      tx.from?.toLowerCase() === address || tx.to?.toLowerCase() === address
    )
    .map(tx => {
      const direction: 'send' | 'receive' =
        tx.from?.toLowerCase() === address ? 'send' : 'receive'
      const counterparty = direction === 'send' ? tx.to : tx.from
      return { ...tx, direction, counterparty }
    })
})

const formatDate = (ts: number) => {
  const d = new Date(ts)
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const generateQrCode = async (address: string) => {
  try {
    // Keep the library's own viewBox: a 64-byte address needs a 49×49 module grid.
    qrCodeSvg.value = await QRCode.toString(toQAddress(address), {
      type: 'svg',
      margin: 0,
      width: 256,
      errorCorrectionLevel: 'M',
      color: { dark: '#000000', light: '#ffffff' },
    })
  } catch (err) {
    qrCodeSvg.value = ''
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
    generateQrCode(toChecksumQAddress(found.address))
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

const navigateToSend = () => {
  if (!wallet.value) return
  router.push({ name: 'send', query: { walletId: wallet.value.id } })
}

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
    const balanceQRL = await getBalance(networkStore.getApiUrl(), walletDetails.value.address)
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
