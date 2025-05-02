<template>
  <div class="flex h-screen bg-bg-primary">
    <!-- Mobile Menu Button - Moved to bottom left -->
    <button 
      @click="toggleSidebar" 
      class="lg:hidden fixed bottom-6 left-6 z-[60] p-3 rounded-full text-text-primary shadow-lg border border-border-color"
      :class="[
        sidebarOpen 
          ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)]' 
          : 'bg-[var(--bg-secondary)] text-[var(--text-primary)]'
      ]"
    >
      <Menu v-if="!sidebarOpen" class="w-6 h-6" />
      <X v-else class="w-6 h-6" />
    </button>

    <!-- Sidebar Overlay (for mobile) -->
    <div 
      v-if="sidebarOpen" 
      class="lg:hidden fixed inset-0 bg-black/50 z-[45]"
      @click="sidebarOpen = false"
    ></div>

    <!-- Sidebar -->
    <div 
      class="fixed lg:static w-64 bg-bg-secondary border-r border-border-color h-full z-[50] transition-transform duration-300 ease-in-out shadow-lg transform flex flex-col"
      :class="[
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      ]"
    >
      <!-- Scrollable Content -->
      <div class="flex-1 overflow-y-auto p-3">
        <div class="mb-3 flex flex-col items-center">
          <div class="mb-1">
            <img 
              src="@/assets/logo/black.svg" 
              alt="QRL Logo" 
              class="h-16 w-auto dark:hidden"
            />
            <img 
              src="@/assets/logo/yellow.svg" 
              alt="QRL Logo" 
              class="h-16 w-auto hidden dark:block"
            />
          </div>
          <h1 class="mb-3 text-xl font-bold text-text-primary">XMSSential</h1>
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
                : 'text-[var(--qrl-dark)] dark:text-white hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]'
            ]"
          >
            <component :is="item.icon" class="w-5 h-5" />
            <span>{{ item.label }}</span>
          </a>
          
          <!-- Wallets Submenu -->
          <div v-if="wallets.length > 0 && !passwordStore.isLocked" class="mt-3 mb-1">
            <div class="px-3 py-1 text-sm font-medium text-[var(--qrl-dark)] dark:text-white">Your Wallets</div>
            <div class="space-y-0.5">
              <a
                v-for="wallet in wallets"
                :key="wallet.id"
                href="#"
                @click.prevent="navigateAndClose(`/wallet/${wallet.id}`)"
                class="w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors text-sm"
                :class="[
                  $route.params.walletId === wallet.id
                    ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)]'
                    : 'text-[var(--qrl-dark)] dark:text-white hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]'
                ]"
              >
                <Wallet class="w-4 h-4" />
                <div class="flex-1">
                  <p class="text-text-primary font-medium">{{ wallet.name || 'Unnamed Wallet' }}</p>
                  <p class="text-text-secondary text-xs">{{ shortenAddress(wallet.address, 20) }}</p>
                  <WalletIcon 
                    :address="wallet.address" 
                    :show-sidebar-identifier="true"
                    :show-qr-code="false"
                    class="mt-0.5"
                  />
                </div>
              </a>
            </div>
          </div>
        </nav>
      </div>

      <!-- Network Status - Fixed at bottom -->
      <div class="flex-shrink-0 p-3 border-t border-border-color bg-bg-secondary">
        <div class="flex items-center gap-2">
          <div class="flex items-center gap-2">
            <Network class="w-4 h-4 text-text-secondary" />
            <NetworkStatus />
          </div>
          <span class="text-sm font-medium text-text-primary capitalize">
            {{ networkStore.networkType }}
            <span v-if="networkStore.networkType === 'custom'" class="text-xs text-text-secondary block">
              {{ networkStore.customEndpoint }}
            </span>
          </span>
        </div>
      </div>
    </div>

    <!-- Main Content -->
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
import { Wallet, Send, History, Settings, PlusCircle, Home, Menu, X, Download, Network } from 'lucide-vue-next'
import { useThemeStore } from '@/stores/theme'
import { usePasswordStore } from '@/stores/password'
import { useWalletStore } from '@/stores/wallet'
import { useNetworkStore } from '@/stores/network'
import { shortenAddress } from '@/helpers/address'
import type { WalletItem } from '@/types/wallet'
import WalletIcon from '@/components/WalletIcon.vue'
import NetworkStatus from '@/components/NetworkStatus.vue'

const router = useRouter()
const route = useRoute()
const themeStore = useThemeStore()
const passwordStore = usePasswordStore()
const walletStore = useWalletStore()
const networkStore = useNetworkStore()

// Sidebar state
const sidebarOpen = ref(false)

// Navigation items
const navItems = computed(() => {
  if (passwordStore.isLocked) {
    return [
      { icon: Home, label: 'Home', path: '/' }
    ]
  }
  return [
    { icon: Home, label: 'Home', path: '/' },
    { icon: Wallet, label: 'Wallets', path: '/wallets' },
    { icon: PlusCircle, label: 'New Wallet', path: '/new-wallet' },
    { icon: Download, label: 'Import Wallet', path: '/import-wallet' },
    { icon: Send, label: 'Send', path: '/send' },
    { icon: History, label: 'History', path: '/history' },
    { icon: Settings, label: 'Settings', path: '/settings' }
  ]
})

// Wallets state
const wallets = computed(() => walletStore.wallets)

// Toggle sidebar
const toggleSidebar = () => {
  console.log('Toggling sidebar, current state:', sidebarOpen.value)
  sidebarOpen.value = !sidebarOpen.value
}

// Navigate and close sidebar
const navigateAndClose = (path: string) => {
  router.push(path)
  // Force close sidebar on mobile regardless of width check
  if (window.innerWidth < 1024) {
    sidebarOpen.value = false
  }
}

// Watch for route changes to close sidebar on mobile
watch(() => route.path, () => {
  if (window.innerWidth < 1024) {
    console.log('Route changed, closing sidebar')
    sidebarOpen.value = false
  }
})

// Load wallets on mount
onMounted(() => {
  // Apply theme on component mount
  themeStore.applyTheme()
  
  // Load wallets
  walletStore.loadWallets()
})

// Provide layout data to child components
provide('layout', {
  wallets: computed(() => walletStore.wallets),
  addWallet: (wallet: WalletItem) => walletStore.addWallet(wallet),
  updateWallet: (id: string, updates: Partial<WalletItem>) => walletStore.updateWallet(id, updates),
  deleteWallet: (id: string) => walletStore.deleteWallet(id)
})
</script>

<style scoped>
@media (max-width: 1023px) {
  .fixed.w-64 {
    transform: translateX(-100%);
  }
  
  .fixed.w-64.translate-x-0 {
    transform: translateX(0);
  }
}

/* Sidebar base styles */
.fixed.w-64 {
  background-color: var(--bg-secondary);
  box-shadow: 0 0 15px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease-in-out;
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow-y: auto;
}

/* Ensure the entire sidebar content has the correct background */
.fixed.w-64 > * {
  background-color: inherit;
}

/* Mobile menu button styles */
@media (max-width: 1023px) {
  .fixed.w-64 {
    transform: translateX(-100%);
  }
  
  .fixed.w-64.translate-x-0 {
    transform: translateX(0);
  }
}
</style> 