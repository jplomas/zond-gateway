<template>
  <div class="flex flex-col h-full">
    <div class="flex justify-between items-center mb-8">
      <h1 class="text-2xl font-semibold tracking-tight text-text-primary flex items-center gap-2">
        Your Wallets
        <button
          type="button"
          @click="refreshAllBalances(true)"
          :disabled="isRefreshingBalances"
          class="p-1 hover:bg-[var(--nav-hover-bg)] rounded-button transition-colors text-text-secondary"
          title="Refresh all balances"
          aria-label="Refresh all balances"
        >
          <RefreshCw :class="['w-4 h-4', isRefreshingBalances ? 'animate-spin' : '']" />
        </button>
      </h1>
      <div class="flex gap-2">
        <button
          type="button"
          @click="navigateToImport"
          class="bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary font-medium text-sm py-2 px-3 rounded-button flex items-center gap-2 border border-border-color"
        >
          <Download class="w-4 h-4" />
          <span class="hidden sm:inline">Add Wallet</span>
        </button>
        <button
          type="button"
          @click="navigateToNewWallet"
          class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-medium text-sm py-2 px-3 rounded-button flex items-center gap-2"
        >
          <PlusCircle class="w-4 h-4" />
          <span class="hidden sm:inline">New Wallet</span>
        </button>
      </div>
    </div>

    <div v-if="wallets.length === 0" class="rounded-card p-10 text-center border border-border-color">
      <Wallet class="w-10 h-10 mx-auto text-text-secondary opacity-60 mb-4" />
      <h2 class="text-lg font-semibold text-text-primary mb-1">No wallets yet</h2>
      <p class="text-text-secondary text-sm mb-5 text-pretty max-w-[40ch] mx-auto">Create a new wallet or add an existing one to your address book.</p>
      <div class="flex justify-center gap-2">
        <button
          type="button"
          @click="navigateToImport"
          class="bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary font-medium text-sm py-2 px-3 rounded-button flex items-center gap-2 border border-border-color"
        >
          <Download class="w-4 h-4" />
          Add Existing
        </button>
        <button
          type="button"
          @click="navigateToNewWallet"
          class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-medium text-sm py-2 px-3 rounded-button flex items-center gap-2"
        >
          <PlusCircle class="w-4 h-4" />
          Create New
        </button>
      </div>
    </div>

    <div v-else class="space-y-6">
      <div v-for="section in walletSections" :key="section.key">
        <h2 v-if="section.label" class="text-sm font-medium uppercase tracking-wide text-text-secondary mb-3">
          {{ section.label }}
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            v-for="wallet in section.items"
            :key="wallet.id"
            type="button"
            class="rounded-card p-4 text-left hover:bg-[var(--nav-hover-bg)] transition-colors border border-border-color"
            @click="navigateToWalletDetail(wallet.id)"
          >
            <div class="flex items-center gap-3">
              <Identicon :hex="hexOf(wallet.address)" :size="40" />
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5 min-w-0">
                  <h3 class="text-text-primary font-medium truncate">{{ wallet.name || 'Unnamed Wallet' }}</h3>
                  <WatchBadge v-if="isWatchOnly(wallet)" />
                </div>
                <p class="text-text-secondary text-xs font-mono tracking-tight truncate">{{ shortenAddress(wallet.address, 20) }}</p>
              </div>
              <p class="text-text-primary font-semibold tabular-nums text-right shrink-0">
                {{ wallet.balance }}
                <span class="text-text-secondary text-xs font-medium">QRL</span>
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { PlusCircle, Wallet, RefreshCw, Download } from 'lucide-vue-next'
import { useWalletStore } from '@/stores/wallet'
import { useNetworkStore } from '@/stores/network'
import { useToastStore } from '@/stores/toast'
import { useSettingsStore } from '@/stores/settings'
import { getBalance } from '@/helpers/rpc'
import Identicon from '@/components/Identicon.vue'
import WatchBadge from '@/components/WatchBadge.vue'
import { addressHexBody } from '@/helpers/identicon'
import { shortenAddress } from '@/helpers/address'
import { addressBookSections, isWatchOnly } from '@/helpers/addressBook'
import type { WalletItem } from '@/types/wallet'

const router = useRouter()
const wallets = ref<WalletItem[]>([])
const walletStore = useWalletStore()
const networkStore = useNetworkStore()
const toastStore = useToastStore()
const settingsStore = useSettingsStore()
const isRefreshingBalances = ref(false)

const hexOf = (address: string) => addressHexBody(address)
const walletSections = computed(() =>
  addressBookSections(
    wallets.value,
    settingsStore.addressBookSort,
    settingsStore.addressBookGrouping
  )
)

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
    await Promise.all(
      wallets.value.map(async w => {
        if (!walletStore.shouldUpdateBalance(w.id, force)) return
        try {
          const balanceQRL = await getBalance(api, w.address)
          walletStore.updateWallet(w.id, { balance: balanceQRL })
        } catch (err) {
          console.error(`Failed balance for ${w.address}:`, err)
        }
      })
    )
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
