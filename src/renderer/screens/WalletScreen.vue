<template>
  <div class="flex flex-col h-full">
    <div class="flex-1">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold text-text-primary">Your Wallets</h1>
        <button 
          @click="navigateToNewWallet" 
          class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-semibold py-2 px-4 rounded flex items-center gap-2"
        >
          <PlusCircle class="w-5 h-5" />
          <span>New Wallet</span>
        </button>
      </div>
      
      <div v-if="wallets.length === 0" class="bg-bg-secondary rounded-lg p-8 text-center">
        <div class="mb-4">
          <Wallet class="w-16 h-16 mx-auto text-text-secondary opacity-50" />
        </div>
        <h2 class="text-xl font-semibold text-text-primary mb-2">No Wallets Yet</h2>
        <p class="text-text-secondary mb-6">Create your first wallet to start managing your QRL.</p>
        <button 
          @click="navigateToNewWallet" 
          class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-semibold py-2 px-6 rounded flex items-center gap-2 mx-auto"
        >
          <PlusCircle class="w-5 h-5" />
          <span>Create Wallet</span>
        </button>
      </div>
      
      <div v-else class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        <div 
          v-for="wallet in wallets" 
          :key="wallet.id" 
          class="bg-bg-secondary rounded-lg p-6 cursor-pointer hover:bg-[var(--nav-hover-bg)] transition-colors border border-border-color"
          @click="navigateToWalletDetail(wallet.id)"
        >
          <div class="flex items-start justify-between mb-4">
            <div class="flex items-center gap-3">
              <div class="bg-[var(--button-primary-bg)] p-2 rounded-full">
                <Wallet class="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 class="text-text-primary font-medium">{{ wallet.name || 'Unnamed Wallet' }}</h3>
                <p class="text-text-secondary text-sm">{{ wallet.shortAddress }}</p>
              </div>
            </div>
            <div class="text-right">
              <p class="text-text-primary font-bold text-lg">{{ wallet.balance }} QRL</p>
            </div>
          </div>
          
          <!-- OTS Keys Display -->
          <OtsKeysDisplay v-if="wallet.otsKeysUsed" :ots-keys-used="wallet.otsKeysUsed" />
          
          <div class="flex justify-end space-x-2 mt-4">
            <button 
              @click.stop="navigateToSend(wallet.id)" 
              class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] text-sm font-medium py-1 px-3 rounded flex items-center gap-1"
            >
              <Send class="w-4 h-4" />
              <span>Send</span>
            </button>
            <button 
              @click.stop="showWalletOptions(wallet)" 
              class="bg-gray-700 hover:bg-gray-600 text-white text-sm font-medium py-1 px-3 rounded flex items-center gap-1"
            >
              <MoreVertical class="w-4 h-4" />
              <span>Options</span>
            </button>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Wallet Options Modal -->
    <div v-if="showOptionsModal" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 w-full max-w-md border border-border-color shadow-xl">
        <h2 class="text-xl font-bold text-[var(--qrl-dark)] dark:text-text-primary mb-4">Wallet Options</h2>
        <div class="space-y-2">
          <button 
            @click="renameSelectedWallet" 
            class="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-[var(--qrl-dark)] dark:text-text-secondary hover:bg-gray-100 dark:hover:bg-[var(--nav-hover-bg)] hover:text-[var(--qrl-dark)]/80 dark:hover:text-[var(--nav-hover-text)]"
          >
            <Edit class="w-5 h-5" />
            <span>Rename Wallet</span>
          </button>
          <button 
            @click="backupSelectedWallet" 
            class="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-[var(--qrl-dark)] dark:text-text-secondary hover:bg-gray-100 dark:hover:bg-[var(--nav-hover-bg)] hover:text-[var(--qrl-dark)]/80 dark:hover:text-[var(--nav-hover-text)]"
          >
            <Download class="w-5 h-5" />
            <span>Backup Wallet</span>
          </button>
          <button 
            @click="deleteSelectedWallet" 
            class="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900 hover:bg-opacity-20"
          >
            <Trash2 class="w-5 h-5" />
            <span>Remove Wallet</span>
          </button>
        </div>
        <div class="mt-6 flex justify-end">
          <button 
            @click="showOptionsModal = false" 
            class="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-[var(--qrl-dark)] dark:text-white font-semibold py-2 px-4 rounded border border-border-color"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Wallet, Send, PlusCircle, MoreVertical, Edit, Download, Trash2 } from 'lucide-vue-next'
import OtsKeysDisplay from '@/components/OtsKeysDisplay.vue'

interface WalletItem {
  id: string
  name: string
  address: string
  shortAddress: string
  balance: string
  otsKeysUsed?: number[]
}

const router = useRouter()
const wallets = ref<WalletItem[]>([])
const showOptionsModal = ref(false)
const selectedWallet = ref<WalletItem | null>(null)

onMounted(() => {
  // In a real application, you would fetch this data from your wallet management system
  // For now, we'll just use placeholder data
  wallets.value = [
    {
      id: 'wallet-1',
      name: 'My Wallet',
      address: 'Q0105001234567890abcdef',
      shortAddress: 'Q0105...90abcdef',
      balance: '100.50',
      otsKeysUsed: generateOtsKeysUsage(256, 15, 5)
    },
    {
      id: 'wallet-2',
      name: 'Savings',
      address: 'Q010500abcdef1234567890',
      shortAddress: 'Q0105...1234567890',
      balance: '250.75',
      otsKeysUsed: generateOtsKeysUsage(256, 8, 2)
    }
  ]
})

// Helper function to generate OTS keys usage data
function generateOtsKeysUsage(totalKeys: number, usedKeys: number, criticalKeys: number): number[] {
  const otsKeysUsed = Array(totalKeys).fill(0)
  
  // Set some keys as used with random percentages
  for (let i = 0; i < usedKeys; i++) {
    const keyIndex = Math.floor(Math.random() * totalKeys)
    // Make sure we don't overwrite existing keys
    if (otsKeysUsed[keyIndex] === 0) {
      // For critical keys, set high usage (>80%)
      if (i < criticalKeys) {
        otsKeysUsed[keyIndex] = 80 + Math.floor(Math.random() * 20)
      } 
      // For other used keys, set moderate usage (50-80%)
      else {
        otsKeysUsed[keyIndex] = 50 + Math.floor(Math.random() * 30)
      }
    } else {
      // If we already set this key, try again
      i--
    }
  }
  
  return otsKeysUsed
}

const navigateToNewWallet = () => {
  router.push('/new-wallet')
}

const navigateToWalletDetail = (walletId: string) => {
  router.push(`/wallet/${walletId}`)
}

const navigateToSend = (walletId: string) => {
  router.push(`/send?wallet=${walletId}`)
}

const showWalletOptions = (wallet: WalletItem) => {
  selectedWallet.value = wallet
  showOptionsModal.value = true
}

const renameSelectedWallet = () => {
  if (selectedWallet.value) {
    router.push(`/wallet/${selectedWallet.value.id}?action=rename`)
    showOptionsModal.value = false
  }
}

const backupSelectedWallet = () => {
  if (selectedWallet.value) {
    router.push(`/wallet/${selectedWallet.value.id}?action=backup`)
    showOptionsModal.value = false
  }
}

const deleteSelectedWallet = () => {
  if (selectedWallet.value) {
    router.push(`/wallet/${selectedWallet.value.id}?action=delete`)
    showOptionsModal.value = false
  }
}
</script> 