<template>
  <div class="flex flex-col h-full">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-text-primary flex items-center gap-2">
        Your Wallets
        <button
          type="button"
          @click="refreshAllBalances(true)"
          :disabled="isRefreshingBalances"
          class="ml-2 p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors"
          title="Refresh all balances"
          aria-label="Refresh all balances"
        >
          <RefreshCw :class="['w-5 h-5', isRefreshingBalances ? 'animate-spin' : '']" />
        </button>
      </h1>
      <div class="flex gap-2">
        <button
          type="button"
          @click="navigateToImport"
          class="bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary font-semibold py-2 px-4 rounded-lg flex items-center gap-2 border border-border-color"
        >
          <Download class="w-5 h-5" />
          <span class="hidden sm:inline">Add Wallet</span>
        </button>
        <button
          type="button"
          @click="navigateToNewWallet"
          class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-semibold py-2 px-4 rounded-lg flex items-center gap-2"
        >
          <PlusCircle class="w-5 h-5" />
          <span class="hidden sm:inline">New Wallet</span>
        </button>
      </div>
    </div>

    <div v-if="wallets.length === 0" class="bg-bg-secondary rounded-lg p-8 text-center border border-border-color">
      <Wallet class="w-12 h-12 mx-auto text-text-secondary opacity-50 mb-3" />
      <h2 class="text-lg font-semibold text-text-primary mb-1">No Wallets Yet</h2>
      <p class="text-text-secondary text-sm mb-5">Create a new wallet or add an existing one to your address book.</p>
      <div class="flex justify-center gap-2">
        <button
          type="button"
          @click="navigateToImport"
          class="bg-bg-primary hover:bg-[var(--nav-hover-bg)] text-text-primary font-semibold py-2 px-4 rounded-lg flex items-center gap-2 border border-border-color"
        >
          <Download class="w-4 h-4" />
          Add Existing
        </button>
        <button
          type="button"
          @click="navigateToNewWallet"
          class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-semibold py-2 px-4 rounded-lg flex items-center gap-2"
        >
          <PlusCircle class="w-4 h-4" />
          Create New
        </button>
      </div>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <button
        v-for="wallet in wallets"
        :key="wallet.id"
        type="button"
        class="bg-bg-secondary rounded-lg p-4 text-left hover:bg-[var(--nav-hover-bg)] transition-colors border border-border-color"
        @click="navigateToWalletDetail(wallet.id)"
      >
        <div class="flex items-start gap-3">
          <Identicon :hex="hexOf(wallet.address)" :size="56" />
          <div class="min-w-0 flex-1">
            <h3 class="text-text-primary font-medium truncate">{{ wallet.name || 'Unnamed Wallet' }}</h3>
            <p class="text-text-secondary text-xs font-mono break-all">{{ shortenAddress(wallet.address, 24) }}</p>
            <p class="mt-2 text-text-primary font-bold">{{ wallet.balance }} QRL</p>
          </div>
        </div>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { PlusCircle, Wallet, RefreshCw, Download } from 'lucide-vue-next'
import { useWalletStore } from '@/stores/wallet'
import { useNetworkStore } from '@/stores/network'
import { useToastStore } from '@/stores/toast'
import BigNumber from 'bignumber.js'
import Identicon from '@/components/Identicon.vue'
import { addressHexBody } from '@/helpers/identicon'
import { shortenAddress } from '@/helpers/address'
import type { WalletItem } from '@/types/wallet'

const router = useRouter()
const wallets = ref<WalletItem[]>([])
const walletStore = useWalletStore()
const networkStore = useNetworkStore()
const toastStore = useToastStore()
const isRefreshingBalances = ref(false)

const hexOf = (address: string) => addressHexBody(address)

watch(
  () => walletStore.wallets,
  next => {
    wallets.value = next
  },
  { immediate: true }
)

const refreshAllBalances = async (force = false) => {
  if (isRefreshingBalances.value) return
  isRefreshingBalances.value = true
  try {
    const api = networkStore.getApiUrl()
    for (const w of wallets.value) {
      if (!walletStore.shouldUpdateBalance(w.id, force)) continue
      try {
        const res = await fetch(`${api}/balance?address=${w.address}`)
        if (!res.ok) throw new Error(`Balance fetch failed (${res.status})`)
        const data = await res.json()
        const raw = data.balance ?? data.result ?? '0'
        const balanceQRL = new BigNumber(typeof raw === 'string' ? raw : String(raw))
          .dividedBy(1e9)
          .toNumber()
        walletStore.updateWallet(w.id, { balance: balanceQRL })
      } catch (err) {
        console.error(`Failed balance for ${w.address}:`, err)
      }
    }
    wallets.value = [...walletStore.wallets]
    if (force) toastStore.showToast('Balances refreshed', 'success')
  } finally {
    isRefreshingBalances.value = false
  }
}

onMounted(() => {
  walletStore.loadWallets()
  setTimeout(() => refreshAllBalances(false), 0)
})

const navigateToNewWallet = () => router.push('/new-wallet')
const navigateToImport = () => router.push('/import-wallet')
const navigateToWalletDetail = (walletId: string) => router.push(`/wallet/${walletId}`)
</script>
