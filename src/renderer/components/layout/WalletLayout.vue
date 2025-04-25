<template>
  <div class="flex h-screen bg-bg-primary">
    <!-- Mobile Menu Button - Moved to bottom left -->
    <button 
      @click="toggleSidebar" 
      class="lg:hidden fixed bottom-6 left-6 z-50 p-3 rounded-full bg-bg-primary text-text-primary hover:bg-[var(--nav-hover-bg)] shadow-lg border border-border-color"
    >
      <Menu v-if="!sidebarOpen" class="w-6 h-6" />
      <X v-else class="w-6 h-6" />
    </button>

    <!-- Sidebar Overlay (for mobile) -->
    <div 
      v-if="sidebarOpen" 
      class="lg:hidden fixed inset-0 bg-black/50 z-40"
      @click="sidebarOpen = false"
    ></div>

    <!-- Sidebar -->
    <div 
      class="fixed lg:static w-64 bg-bg-secondary p-4 border-r border-border-color h-full z-40 transition-transform duration-300 ease-in-out shadow-lg"
      :class="[
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      ]"
    >
      <div class="mb-8 flex flex-col items-center">
        <div class="mb-4">
          <img 
            src="@/assets/logo/black.svg" 
            alt="QRL Logo" 
            class="h-24 w-auto dark:hidden"
          />
          <img 
            src="@/assets/logo/yellow.svg" 
            alt="QRL Logo" 
            class="h-24 w-auto hidden dark:block"
          />
        </div>
        <h1 class="text-2xl font-bold text-text-primary">XMSSential</h1>
      </div>
      <nav>
        <a 
          href="#" 
          @click.prevent="navigateAndClose('/')"
          class="w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors"
          :class="[
            $route.path === '/'
              ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)]'
              : 'text-[var(--qrl-dark)] dark:text-white hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]'
          ]"
        >
          <Home class="w-6 h-6" />
          <span>Home</span>
        </a>
        
        <a 
          href="#" 
          @click.prevent="navigateAndClose('/wallets')"
          class="w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors"
          :class="[
            $route.path === '/wallets'
              ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)]'
              : 'text-[var(--qrl-dark)] dark:text-white hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]'
          ]"
        >
          <Wallet class="w-6 h-6" />
          <span>Wallets</span>
        </a>
        
        <a 
          href="#" 
          @click.prevent="navigateAndClose('/new-wallet')"
          class="w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors"
          :class="[
            $route.path === '/new-wallet'
              ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)]'
              : 'text-[var(--qrl-dark)] dark:text-white hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]'
          ]"
        >
          <PlusCircle class="w-6 h-6" />
          <span>New Wallet</span>
        </a>
        
        <a 
          href="#" 
          @click.prevent="navigateAndClose('/send')"
          class="w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors"
          :class="[
            $route.path === '/send'
              ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)]'
              : 'text-[var(--qrl-dark)] dark:text-white hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]'
          ]"
        >
          <Send class="w-6 h-6" />
          <span>Send</span>
        </a>
        
        <a 
          href="#" 
          @click.prevent="navigateAndClose('/history')"
          class="w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors"
          :class="[
            $route.path === '/history'
              ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)]'
              : 'text-[var(--qrl-dark)] dark:text-white hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]'
          ]"
        >
          <History class="w-6 h-6" />
          <span>History</span>
        </a>
        
        <a 
          href="#" 
          @click.prevent="navigateAndClose('/settings')"
          class="w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors"
          :class="[
            $route.path === '/settings'
              ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)]'
              : 'text-[var(--qrl-dark)] dark:text-white hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]'
          ]"
        >
          <Settings class="w-6 h-6" />
          <span>Settings</span>
        </a>
        
        <!-- Wallets Submenu -->
        <div v-if="wallets.length > 0" class="mt-4 mb-2">
          <div class="px-4 py-2 text-sm font-medium text-[var(--qrl-dark)] dark:text-white">Your Wallets</div>
          <div class="space-y-1">
            <a
              v-for="wallet in wallets"
              :key="wallet.id"
              href="#"
              @click.prevent="navigateAndClose(`/wallet/${wallet.id}`)"
              class="w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors text-sm"
              :class="[
                $route.params.walletId === wallet.id
                  ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)]'
                  : 'text-[var(--qrl-dark)] dark:text-white hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]'
              ]"
            >
              <Wallet class="w-4 h-4" />
              <div class="flex-1">
                <p class="text-text-primary font-medium">{{ wallet.name || 'Unnamed Wallet' }}</p>
                <p class="text-text-secondary text-sm">{{ shortenAddress(wallet.address, 16) }}</p>
                <WalletIcon 
                  :address="wallet.address" 
                  :show-sidebar-identifier="true"
                  :show-qr-code="false"
                  class="mt-1"
                />
              </div>
            </a>
          </div>
        </div>
      </nav>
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
import { onMounted, ref, watch, onUnmounted, provide } from 'vue'
import { Wallet, Send, History, Settings, PlusCircle, Home, Menu, X } from 'lucide-vue-next'
import { useThemeStore } from '@/stores/theme'
import { shortenAddress } from '@/helpers/address'
import WalletIcon from '@/components/WalletIcon.vue'

const router = useRouter()
const route = useRoute()
const themeStore = useThemeStore()

// Sidebar state
const sidebarOpen = ref(false)

// Toggle sidebar
const toggleSidebar = () => {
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

// Define wallet interface
interface WalletItem {
  id: string
  name: string
  address: string
  balance: number
  seedPhrase?: string
  otsKeysUsed?: number[]
}

// Wallets state
const wallets = ref<WalletItem[]>([])

// Load wallets from localStorage
const loadWallets = () => {
  const savedWallets = localStorage.getItem('qrl-wallets')
  if (savedWallets) {
    try {
      wallets.value = JSON.parse(savedWallets)
    } catch (e) {
      console.error('Failed to parse saved wallets:', e)
      wallets.value = []
    }
  } else {
    wallets.value = []
  }
}

// Define custom event type
interface WalletUpdateEvent extends CustomEvent {
  detail: {
    id: string
    name: string
  }
}

onMounted(() => {
  // Apply theme on component mount
  themeStore.applyTheme()
  
  // Load wallets
  loadWallets()

  // Add event listener for wallet updates
  window.addEventListener('wallet-updated', handleWalletUpdate)
})

// Handle wallet update event
const handleWalletUpdate = (event: Event) => {
  const { id, name } = (event as WalletUpdateEvent).detail
  const index = wallets.value.findIndex(w => w.id === id)
  if (index !== -1) {
    wallets.value[index].name = name
    saveWallets()
  }
}

// Clean up event listener
onUnmounted(() => {
  window.removeEventListener('wallet-updated', handleWalletUpdate)
})

// Save wallets to localStorage
const saveWallets = () => {
  localStorage.setItem('qrl-wallets', JSON.stringify(wallets.value))
}

// Add a new wallet
const addWallet = (wallet: WalletItem) => {
  wallets.value.push(wallet)
  saveWallets()
}

// Update a wallet
const updateWallet = (id: string, updates: Partial<WalletItem>) => {
  const index = wallets.value.findIndex(w => w.id === id)
  if (index !== -1) {
    wallets.value[index] = { ...wallets.value[index], ...updates }
    saveWallets()
  }
}

// Provide layout data to child components
provide('layout', {
  wallets,
  addWallet,
  updateWallet
})
</script>

<style scoped>
@media (max-width: 719px) {
  .sidebar-open {
    transform: translateX(0);
  }
  
  /* Add padding to the top of the sidebar to avoid hamburger overlap */
  .fixed.w-64 nav {
    padding-top: 1rem;
  }
}

/* Sidebar base styles */
.fixed.w-64 {
  background-color: var(--bg-secondary);
  box-shadow: 0 0 15px rgba(0, 0, 0, 0.1);
  transition: background-color 0.3s ease, transform 0.3s ease-in-out;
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
.lg\:hidden.fixed.bottom-6.left-6 {
  background-color: var(--bg-primary);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transition: background-color 0.3s ease;
}

/* Light mode styles */
:root[data-theme="light"] {
  .fixed.w-64 {
    background-color: var(--bg-secondary);
  }
  
  .lg\:hidden.fixed.bottom-6.left-6 {
    background-color: var(--bg-primary);
    border: 1px solid #e5e7eb;
  }
}

/* Dark mode styles */
:root[data-theme="dark"] {
  .fixed.w-64 {
    background-color: var(--bg-secondary);
  }
  
  .lg\:hidden.fixed.bottom-6.left-6 {
    background-color: var(--bg-primary);
    border: 1px solid #333333;
  }
}
</style> 