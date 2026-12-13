<template>
  <div class="flex h-screen bg-bg-primary">
    <button
      type="button"
      @click="toggleSidebar"
      class="lg:hidden fixed bottom-6 left-6 z-[60] p-3 rounded-full bg-bg-secondary text-text-primary shadow-lg border border-border-color"
      aria-label="Toggle sidebar"
    >
      <Menu v-if="!sidebarOpen" class="w-6 h-6" />
      <X v-else class="w-6 h-6" />
    </button>

    <div
      v-if="sidebarOpen"
      class="lg:hidden fixed inset-0 bg-black/50 z-[45]"
      @click="sidebarOpen = false"
    ></div>

    <div
      class="fixed lg:static w-64 bg-bg-secondary border-r border-border-color h-full z-[50] transition-transform duration-300 ease-in-out shadow-lg transform flex flex-col"
      :class="[sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0']"
    >
      <div class="flex-1 overflow-y-auto p-3">
        <div class="mb-5 px-2 pt-2">
          <img
            src="@/assets/logo/zond-light.svg"
            alt="Zond Gateway"
            class="w-full h-auto not-dark:block hidden"
          />
          <img
            src="@/assets/logo/zond-dark.svg"
            alt="Zond Gateway"
            class="w-full h-auto dark:block hidden"
          />
        </div>

        <nav>
          <a
            v-for="item in navItems"
            :key="item.path"
            href="#"
            @click.prevent="navigateAndClose(item.path)"
            class="w-full flex items-center gap-2.5 px-3 py-2 rounded-button mb-0.5 text-sm font-medium transition-colors"
            :class="[
              $route.path === item.path
                ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)]'
                : 'text-text-primary hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]',
            ]"
          >
            <component :is="item.icon" class="w-5 h-5" />
            <span>{{ item.label }}</span>
          </a>

          <div
            v-if="!passwordStore.isLocked"
            class="mt-4 mb-1"
          >
            <div class="flex items-center justify-between px-3 py-1">
              <span class="text-xs font-semibold text-text-secondary uppercase tracking-wide">Address Book</span>
              <button
                type="button"
                @click="openAddAddress"
                class="p-1 -mr-1 rounded-button text-text-secondary hover:text-text-primary hover:bg-[var(--nav-hover-bg)] transition-colors"
                title="Add an address to watch or send to"
                aria-label="Add address"
              >
                <Plus class="w-4 h-4" />
              </button>
            </div>
            <template v-for="section in walletSections" :key="section.key">
              <div
                v-if="section.label"
                class="px-3 pt-2 pb-1 text-xs font-medium uppercase tracking-wide text-text-secondary/80"
              >
                {{ section.label }}
              </div>
              <div class="space-y-0.5 mb-2">
                <a
                  v-for="wallet in section.items"
                  :key="wallet.id"
                  href="#"
                  @click.prevent="navigateAndClose(`/wallet/${wallet.id}`)"
                  class="w-full flex items-center gap-2.5 px-3 py-2 rounded-button transition-colors"
                  :class="[
                    $route.params.walletId === wallet.id
                      ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)]'
                      : 'text-text-primary hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]',
                  ]"
                >
                  <Identicon :hex="hexOf(wallet.address)" :size="24" />
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1 min-w-0">
                      <p class="text-sm font-medium truncate">{{ wallet.name || 'Unnamed' }}</p>
                      <WatchBadge v-if="isWatchOnly(wallet)" icon-only />
                    </div>
                    <p
                      class="text-xs font-mono truncate"
                      :class="
                        $route.params.walletId === wallet.id
                          ? 'opacity-70'
                          : 'text-text-secondary'
                      "
                    >
                      {{ shortenAddress(wallet.address) }}
                    </p>
                  </div>
                  <p
                    class="text-xs font-medium tabular-nums shrink-0"
                    :class="
                      $route.params.walletId === wallet.id
                        ? 'opacity-90'
                        : 'text-text-secondary'
                    "
                  >
                    {{ formatBalance(wallet.balance) }}
                  </p>
                </a>
              </div>
            </template>
          </div>
        </nav>
      </div>

      <div
        v-if="!passwordStore.isLocked"
        class="flex-shrink-0 p-3 border-t border-border-color bg-bg-secondary"
      >
        <button
          type="button"
          @click="openNetworkSettings"
          class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-button border border-border-color bg-bg-primary hover:bg-[var(--nav-hover-bg)] transition-colors"
        >
          <span class="flex items-center gap-2 min-w-0">
            <NetworkStatus />
            <span class="text-sm font-medium text-text-primary capitalize truncate">
              {{ networkStore.networkType }}
            </span>
          </span>
          <ChevronRight class="w-4 h-4 text-text-secondary shrink-0" />
        </button>
      </div>
    </div>

    <div class="flex-1 overflow-auto">
      <div class="p-8 lg:ml-0">
        <router-view></router-view>
      </div>
    </div>

    <div
      v-if="showAddAddress"
      class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4 overflow-auto"
      @click.self="closeAddAddress"
    >
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-text-primary">Add Address</h2>
          <button
            type="button"
            @click="closeAddAddress"
            class="p-2 text-text-secondary hover:text-text-primary transition-colors"
            aria-label="Close"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <p class="text-text-secondary text-sm mb-4 text-pretty">
          Save an address to watch its balance or send to it. No signing key is stored — this is
          a watch-only entry.
        </p>
        <div class="space-y-3">
          <div>
            <label for="watchAddress" class="block text-sm font-medium text-text-primary mb-1">Address</label>
            <textarea
              id="watchAddress"
              name="watchAddress"
              ref="addAddressInputRef"
              v-model="addAddressInput"
              rows="2"
              class="w-full p-3 rounded-button border border-input-border bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] font-mono text-sm"
              placeholder="Q + 128 hex characters"
              autocomplete="off"
              spellcheck="false"
              @input="addAddressError = ''"
            ></textarea>
          </div>
          <div>
            <label for="watchName" class="block text-sm font-medium text-text-primary mb-1">Name (optional)</label>
            <input
              id="watchName"
              name="watchName"
              v-model="addAddressName"
              type="text"
              class="w-full p-3 rounded-button border border-input-border bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
              placeholder="e.g. Exchange deposit"
              @keydown.enter.prevent="confirmAddAddress"
            />
          </div>
        </div>
        <div v-if="addAddressError" class="mt-3 p-2 rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm">
          {{ addAddressError }}
        </div>
        <div class="mt-6 flex justify-end gap-3">
          <button
            type="button"
            @click="closeAddAddress"
            class="px-4 py-2 rounded-button border border-border-color bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="confirmAddAddress"
            :disabled="!addAddressInput.trim()"
            class="px-4 py-2 rounded-button bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-medium disabled:opacity-50 flex items-center gap-2"
          >
            <Plus class="w-4 h-4" />
            Add
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'
import { onMounted, nextTick, ref, watch, provide, computed } from 'vue'
import {
  Wallet,
  Send,
  History,
  Settings,
  PlusCircle,
  Plus,
  Home,
  Menu,
  X,
  Download,
  ChevronRight,
  ShieldCheck,
} from 'lucide-vue-next'
import { useThemeStore } from '@/stores/theme'
import { usePasswordStore } from '@/stores/password'
import { useWalletStore } from '@/stores/wallet'
import { useNetworkStore } from '@/stores/network'
import { useSettingsStore } from '@/stores/settings'
import { useToastStore } from '@/stores/toast'
import { shortenAddress, toQAddress } from '@/helpers/address'
import { addressHexBody } from '@/helpers/identicon'
import { addressBookSections, isWatchOnly } from '@/helpers/addressBook'
import type { WalletItem } from '@/types/wallet'
import Identicon from '@/components/Identicon.vue'
import WatchBadge from '@/components/WatchBadge.vue'
import NetworkStatus from '@/components/NetworkStatus.vue'

const router = useRouter()
const route = useRoute()
const themeStore = useThemeStore()
const passwordStore = usePasswordStore()
const walletStore = useWalletStore()
const networkStore = useNetworkStore()
const settingsStore = useSettingsStore()
const toastStore = useToastStore()

const sidebarOpen = ref(false)

// Add-address dialog (watch-only entry to track or send to).
const showAddAddress = ref(false)
const addAddressInput = ref('')
const addAddressName = ref('')
const addAddressError = ref('')
const addAddressInputRef = ref<HTMLTextAreaElement | null>(null)

const navItems = computed(() => {
  if (passwordStore.isLocked) {
    return [{ icon: Home, label: 'Home', path: '/' }]
  }
  return [
    { icon: Home, label: 'Home', path: '/' },
    { icon: Wallet, label: 'Wallets', path: '/wallets' },
    { icon: PlusCircle, label: 'New Wallet', path: '/new-wallet' },
    { icon: Download, label: 'Add Wallet', path: '/import-wallet' },
    { icon: Send, label: 'Send', path: '/send' },
    { icon: History, label: 'History', path: '/history' },
    { icon: ShieldCheck, label: 'XMSS Upgrade', path: '/xmss-upgrade' },
    { icon: Settings, label: 'Settings', path: '/settings' },
  ]
})

const walletSections = computed(() =>
  addressBookSections(
    walletStore.wallets,
    settingsStore.addressBookSort,
    settingsStore.addressBookGrouping
  )
)
const hexOf = (address: string) => addressHexBody(address)
// Truncates toward zero — we never want to show a rounded-up balance the user
// doesn't actually have (e.g. 94.999999 must read "94.99", not "95.00").
const truncate = (n: number, decimals: number): string => {
  const factor = 10 ** decimals
  const truncated = Math.trunc(n * factor) / factor
  return truncated.toFixed(decimals)
}

const formatBalance = (value: number | undefined | null): string => {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 0
  if (n <= 0) return '0'
  if (n < 0.0001) return '<0.0001'
  if (n < 1) return truncate(n, 4)
  if (n < 1000) return truncate(n, 2)
  return Math.floor(n).toLocaleString()
}

const toggleSidebar = () => {
  sidebarOpen.value = !sidebarOpen.value
}

const navigateAndClose = (path: string) => {
  router.push(path)
  if (window.innerWidth < 1024) sidebarOpen.value = false
}

const openAddAddress = async () => {
  addAddressInput.value = ''
  addAddressName.value = ''
  addAddressError.value = ''
  showAddAddress.value = true
  await nextTick()
  addAddressInputRef.value?.focus()
}

const closeAddAddress = () => {
  showAddAddress.value = false
}

const confirmAddAddress = () => {
  const raw = addAddressInput.value.trim()
  if (!raw) return
  let qAddress: string
  try {
    qAddress = toQAddress(raw)
  } catch (err) {
    addAddressError.value = err instanceof Error ? err.message : 'Not a valid QRL address'
    return
  }
  const existed = Boolean(walletStore.getByAddress(qAddress))
  // Watch-only: never stores a key. If the address is already owned, this leaves
  // it untouched and just navigates there.
  const wallet = walletStore.addWatchAddress(qAddress, addAddressName.value)
  toastStore.showToast(existed ? 'Address already in your book' : 'Address added', existed ? 'info' : 'success')
  showAddAddress.value = false
  navigateAndClose(`/wallet/${wallet.id}`)
}

const openNetworkSettings = () => {
  router.push({ path: '/settings', query: { openSection: 'network' } })
  if (window.innerWidth < 1024) sidebarOpen.value = false
}

watch(
  () => route.path,
  () => {
    if (window.innerWidth < 1024) sidebarOpen.value = false
  }
)

onMounted(() => {
  themeStore.applyTheme()
  walletStore.loadWallets()
})

provide('layout', {
  wallets: computed(() => walletStore.wallets),
  addWallet: (wallet: WalletItem) => walletStore.addWallet(wallet),
  updateWallet: (id: string, updates: Partial<WalletItem>) =>
    walletStore.updateWallet(id, updates),
  deleteWallet: (id: string) => walletStore.deleteWallet(id),
})
</script>
