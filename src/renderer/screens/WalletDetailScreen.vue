<template>
  <div class="flex flex-col h-full">
    <div class="flex-1 p-6">
      <div class="flex justify-between items-start mb-6">
        <div>
          <h1 class="text-2xl font-bold text-text-primary mb-2">{{ wallet?.name || 'Unnamed Wallet' }}</h1>
          <p class="text-text-secondary">{{ wallet?.address }}</p>
        </div>
        <div class="flex space-x-2">
          <button 
            @click="showRenameModal = true" 
            class="bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary font-semibold py-2 px-4 rounded flex items-center gap-2 border border-border-color"
          >
            <Edit class="w-5 h-5" />
            <span>Rename</span>
          </button>
          <button 
            @click="showBackupModal = true" 
            class="bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary font-semibold py-2 px-4 rounded flex items-center gap-2 border border-border-color"
          >
            <Download class="w-5 h-5" />
            <span>Backup</span>
          </button>
          <button 
            @click="showDeleteModal = true" 
            class="bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary font-semibold py-2 px-4 rounded flex items-center gap-2 border border-border-color"
          >
            <Trash2 class="w-5 h-5" />
            <span>Delete</span>
          </button>
        </div>
      </div>
      
      <div class="bg-bg-secondary rounded-lg p-6 mb-6 border border-border-color">
        <h2 class="text-lg font-semibold text-text-primary mb-2">Balance</h2>
        <p class="text-3xl font-bold text-text-primary">{{ wallet?.balance || '0.00' }} QRL</p>
      </div>
      
      <!-- OTS Keys Display -->
      <div v-if="wallet?.otsKeysUsed" class="bg-bg-secondary rounded-lg p-6 mb-6 border border-border-color">
        <h2 class="text-lg font-semibold text-text-primary mb-2">OTS Keys</h2>
        <OtsKeysDisplay :ots-keys-used="wallet.otsKeysUsed" />
      </div>
      
      <div class="flex space-x-4">
        <button 
          @click="navigateToSend" 
          class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-semibold py-2 px-4 rounded flex items-center gap-2"
        >
          <Send class="w-5 h-5" />
          <span>Send</span>
        </button>
        <button 
          @click="navigateToHistory" 
          class="bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary font-semibold py-2 px-4 rounded flex items-center gap-2 border border-border-color"
        >
          <History class="w-5 h-5" />
          <span>History</span>
        </button>
      </div>
    </div>
    
    <!-- Rename Modal -->
    <div v-if="showRenameModal" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-[var(--qrl-dark)] dark:text-text-primary">Rename Wallet</h2>
          <button 
            @click="showRenameModal = false" 
            class="p-2 text-[var(--qrl-dark)] dark:text-text-secondary hover:text-[var(--qrl-dark)]/80 dark:hover:text-text-primary transition-colors"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <div class="mb-4">
          <label for="wallet-name" class="block text-sm font-medium text-[var(--qrl-dark)] dark:text-text-secondary mb-2">Wallet Name</label>
          <input 
            id="wallet-name" 
            v-model="newWalletName" 
            type="text" 
            class="w-full bg-white dark:bg-input-bg text-[var(--qrl-dark)] dark:text-input-text rounded-lg px-4 py-3 focus:outline-none border border-input-border"
            placeholder="Enter wallet name"
          />
        </div>
        <div class="flex justify-end space-x-3">
          <button 
            @click="showRenameModal = false" 
            class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-[var(--qrl-dark)] dark:text-text-primary font-semibold py-2 px-4 rounded border border-border-color"
          >
            Cancel
          </button>
          <button 
            @click="renameWallet" 
            class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-semibold py-2 px-4 rounded"
            :disabled="!newWalletName.trim()"
          >
            Save
          </button>
        </div>
      </div>
    </div>
    
    <!-- Backup Modal -->
    <div v-if="showBackupModal" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-[var(--qrl-dark)] dark:text-text-primary">Backup Wallet</h2>
          <button 
            @click="showBackupModal = false" 
            class="p-2 text-[var(--qrl-dark)] dark:text-text-secondary hover:text-[var(--qrl-dark)]/80 dark:hover:text-text-primary transition-colors"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <p class="text-[var(--qrl-dark)] dark:text-text-secondary mb-4">
          Your seed phrase is the only way to recover your wallet if you lose access to your device.
          Write it down and store it in a secure location.
        </p>
        <div class="bg-white dark:bg-input-bg p-4 rounded border border-input-border mb-4">
          <p class="text-[var(--qrl-dark)] dark:text-input-text font-mono text-sm break-all">{{ wallet?.seedPhrase }}</p>
        </div>
        <div class="flex justify-end space-x-3">
          <button 
            @click="showBackupModal = false" 
            class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-[var(--qrl-dark)] dark:text-text-primary font-semibold py-2 px-4 rounded border border-border-color"
          >
            Close
          </button>
          <button 
            @click="copySeedPhrase" 
            class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-semibold py-2 px-4 rounded"
          >
            Copy to Clipboard
          </button>
        </div>
      </div>
    </div>
    
    <!-- Delete Modal -->
    <div v-if="showDeleteModal" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-[var(--qrl-dark)] dark:text-text-primary">Remove Wallet</h2>
          <button 
            @click="showDeleteModal = false" 
            class="p-2 text-[var(--qrl-dark)] dark:text-text-secondary hover:text-[var(--qrl-dark)]/80 dark:hover:text-text-primary transition-colors"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <p class="text-[var(--qrl-dark)] dark:text-text-secondary mb-4">
          Are you sure you want to remove this wallet? This action cannot be undone.
          Make sure you have backed up your wallet before proceeding.
        </p>
        <div class="mb-4">
          <label class="flex items-center">
            <input 
              type="checkbox" 
              v-model="confirmDelete" 
              class="mr-2"
            />
            <span class="text-[var(--qrl-dark)] dark:text-text-secondary">I understand that this action cannot be undone</span>
          </label>
        </div>
        <div class="flex justify-end space-x-3">
          <button 
            @click="showDeleteModal = false" 
            class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-[var(--qrl-dark)] dark:text-text-primary font-semibold py-2 px-4 rounded border border-border-color"
          >
            Cancel
          </button>
          <button 
            @click="deleteWallet" 
            class="bg-[var(--error-color)] hover:bg-[var(--error-color)]/80 text-white font-semibold py-2 px-4 rounded"
            :disabled="!confirmDelete"
          >
            Remove Wallet
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Send, History, Edit, Download, Trash2, X } from 'lucide-vue-next'
import OtsKeysDisplay from '@/components/OtsKeysDisplay.vue'

interface WalletData {
  id: string
  name: string
  address: string
  balance: string
  seedPhrase?: string
  otsKeysUsed?: number[]
}

const route = useRoute()
const router = useRouter()
const wallet = ref<WalletData | null>(null)

// Modal states
const showRenameModal = ref(false)
const showBackupModal = ref(false)
const showDeleteModal = ref(false)
const newWalletName = ref('')
const confirmDelete = ref(false)

onMounted(() => {
  // In a real application, you would fetch the wallet details from your wallet management system
  // For now, we'll just use a placeholder
  wallet.value = {
    id: route.params.walletId as string,
    name: 'My Wallet',
    address: 'Q010500...',
    balance: '100.00',
    seedPhrase: 'word1 word2 word3 word4 word5 word6 word7 word8 word9 word10 word11 word12',
    otsKeysUsed: generateOtsKeysUsage(256, 15, 5)
  }
  
  // Initialize the new wallet name with the current name
  newWalletName.value = wallet.value.name
  
  // Check if there's an action parameter in the URL
  checkForActionParameter()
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

// Watch for route changes to handle action parameters
watch(() => route.query.action, (newAction) => {
  if (newAction) {
    checkForActionParameter()
  }
})

// Check for action parameter in the URL and open the corresponding modal
const checkForActionParameter = () => {
  const action = route.query.action as string
  
  if (action === 'rename') {
    showRenameModal.value = true
    // Remove the action parameter from the URL without triggering a navigation
    router.replace({ query: {} })
  } else if (action === 'backup') {
    showBackupModal.value = true
    router.replace({ query: {} })
  } else if (action === 'delete') {
    showDeleteModal.value = true
    router.replace({ query: {} })
  }
}

const navigateToSend = () => {
  router.push('/send')
}

const navigateToHistory = () => {
  router.push('/history')
}

const renameWallet = () => {
  if (wallet.value && newWalletName.value.trim()) {
    // In a real application, you would update the wallet name in your wallet management system
    wallet.value.name = newWalletName.value.trim()
    showRenameModal.value = false
  }
}

const copySeedPhrase = () => {
  if (wallet.value?.seedPhrase) {
    navigator.clipboard.writeText(wallet.value.seedPhrase)
      .then(() => {
        // Show success message
        console.log('Seed phrase copied to clipboard')
      })
      .catch(err => {
        console.error('Failed to copy seed phrase: ', err)
      })
  }
}

const deleteWallet = () => {
  if (wallet.value && confirmDelete.value) {
    // In a real application, you would delete the wallet from your wallet management system
    console.log(`Deleting wallet: ${wallet.value.id}`)
    showDeleteModal.value = false
    router.push('/')
  }
}
</script> 