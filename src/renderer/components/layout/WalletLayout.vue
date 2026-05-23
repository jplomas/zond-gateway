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
        <div class="mb-4 flex flex-col items-center pt-2">
          <img
            src="@/assets/logo/black.svg"
            alt="Zond"
            class="h-12 w-auto dark:hidden mb-1"
          />
          <img
            src="@/assets/logo/yellow.svg"
            alt="Zond"
            class="h-12 w-auto hidden dark:block mb-1"
          />
          <h1 class="text-xl font-bold text-text-primary">Zond</h1>
          <p class="text-xs text-text-secondary">QRL v2 Wallet</p>
        </div>

        <nav>
          <a
            v-for="item in navItems"
            :key="item.path"
            href="#"
            @click.prevent="navigateAndClose(item.path)"
            class="w-full flex items-center gap-2 px-3 py-2 rounded-lg mb-1 transition-colors"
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
            v-if="wallets.length > 0 && !passwordStore.isLocked"
            class="mt-4 mb-1"
          >
            <div class="px-3 py-1 text-xs font-semibold text-text-secondary uppercase tracking-wide">
              Address Book
            </div>
            <div class="space-y-0.5">
              <a
                v-for="wallet in wallets"
                :key="wallet.id"
                href="#"
                @click.prevent="navigateAndClose(`/wallet/${wallet.id}`)"
                class="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors"
                :class="[
                  $route.params.walletId === wallet.id
                    ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)]'
                    : 'text-text-primary hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]',
                ]"
              >
                <Identicon :hex="hexOf(wallet.address)" :size="28" />
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-medium truncate">{{ wallet.name || 'Unnamed' }}</p>
                  <p
                    class="text-xs font-mono truncate"
                    :class="
                      $route.params.walletId === wallet.id
                        ? 'opacity-80'
                        : 'text-text-secondary'
                    "
                  >
                    {{ shortenAddress(wallet.address) }}
                  </p>
                </div>
              </a>
            </div>
          </div>
        </nav>
      </div>

      <div class="flex-shrink-0 p-3 border-t border-border-color bg-bg-secondary">
        <div class="flex items-center gap-2">
          <Network class="w-4 h-4 text-text-secondary" />
          <NetworkStatus />
          <span class="text-sm font-medium text-text-primary capitalize">
            {{ networkStore.networkType }}
          </span>
        </div>
      </div>
    </div>

    <div class="flex-1 overflow-auto">
      <div class="p-8 lg:ml-0">
        <router-view></router-view>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'
import { onMounted, ref, watch, provide, computed } from 'vue'
import {
  Wallet,
  Send,
  History,
  Settings,
  PlusCircle,
  Home,
  Menu,
  X,
  Download,
  Network,
} from 'lucide-vue-next'
import { useThemeStore } from '@/stores/theme'
import { usePasswordStore } from '@/stores/password'
import { useWalletStore } from '@/stores/wallet'
import { useNetworkStore } from '@/stores/network'
import { shortenAddress } from '@/helpers/address'
import { addressHexBody } from '@/helpers/identicon'
import type { WalletItem } from '@/types/wallet'
import Identicon from '@/components/Identicon.vue'
import NetworkStatus from '@/components/NetworkStatus.vue'

const router = useRouter()
const route = useRoute()
const themeStore = useThemeStore()
const passwordStore = usePasswordStore()
const walletStore = useWalletStore()
const networkStore = useNetworkStore()

const sidebarOpen = ref(false)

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
    { icon: Settings, label: 'Settings', path: '/settings' },
  ]
})

const wallets = computed(() => walletStore.wallets)
const hexOf = (address: string) => addressHexBody(address)

const toggleSidebar = () => {
  sidebarOpen.value = !sidebarOpen.value
}

const navigateAndClose = (path: string) => {
  router.push(path)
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
