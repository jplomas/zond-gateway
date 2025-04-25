<template>
  <div class="flex flex-col h-full">
    <div class="flex-1 p-6">
      <div class="flex justify-between items-start mb-6">
        <div class="flex items-start gap-4">
          <div class="flex items-center justify-between mb-6">
            <div class="flex items-center space-x-4">
              <WalletIcon
                :address="wallet?.address || ''"
                :size="48"
                :show-sidebar-identifier="true"
                :show-qr-code="settingsStore.showWalletQrCode"
                @qr-code-click="showQrCodeModal = true"
              />
              <div class="flex flex-col">
                <div class="flex items-center gap-2">
                  <h1 class="text-2xl font-bold text-text-primary">{{ wallet?.name || 'Unnamed Wallet' }}</h1>
                  <button 
                    @click="() => { newWalletName = wallet?.name || ''; showRenameModal = true; }"
                    class="p-1 text-text-secondary hover:text-text-primary/80 dark:hover:text-text-primary/80 hover:scale-110 transition-all duration-150 focus:outline-none"
                    title="Rename wallet"
                  >
                    <Edit class="w-4 h-4" />
                  </button>
                </div>
                <div class="flex items-center gap-2">
                  <p class="text-text-secondary break-all">{{ wallet?.address }}</p>
                  <button 
                    @click="copyToClipboard(wallet?.address, 'address')"
                    class="p-1 text-text-secondary hover:text-text-primary/80 dark:hover:text-text-primary/80 active:text-text-primary/60 dark:active:text-text-primary/60 hover:scale-110 active:scale-95 transition-all duration-150"
                    title="Copy to clipboard"
                  >
                    <Copy class="w-4 h-4" />
                  </button>
                </div>
                <ColoredIdentifier 
                  v-if="settingsStore.showColoredWalletIds" 
                  :address="wallet?.address || ''" 
                  class="mt-2"
                />
              </div>
            </div>
          </div>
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
      
      <div class="flex justify-between items-center">
        <button 
          @click="navigateToHistory" 
          class="bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary font-semibold py-2 px-4 rounded flex items-center gap-2 border border-border-color cursor-pointer"
        >
          <History class="w-5 h-5" />
          <span class="hidden sm:inline">History</span>
        </button>

        <!-- Tools Menu Button -->
        <div class="relative">
          <button 
            @click="showToolsMenu = !showToolsMenu" 
            class="bg-bg-secondary hover:bg-[var(--nav-hover-bg)] text-text-primary font-semibold py-2 px-4 rounded flex items-center gap-2 border border-border-color cursor-pointer"
          >
            <MoreVertical class="w-5 h-5" />
            <span class="hidden sm:inline">Tools</span>
          </button>
          
          <!-- Tools Menu Popover -->
          <div 
            v-if="showToolsMenu" 
            class="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-border-color z-50"
          >
            <div class="py-1">
              <button 
                @click="showRenameModal = true; showToolsMenu = false" 
                class="w-full flex items-center gap-3 px-4 py-2 text-left text-text-primary dark:text-text-primary hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
              >
                <Edit class="w-5 h-5" />
                <span>Rename Wallet</span>
              </button>
              <button 
                @click="showBackupModal = true; showToolsMenu = false" 
                class="w-full flex items-center gap-3 px-4 py-2 text-left text-text-primary dark:text-text-primary hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
              >
                <Download class="w-5 h-5" />
                <span>Backup Wallet</span>
              </button>
              <button 
                @click="showDeleteModal = true; showToolsMenu = false" 
                class="w-full flex items-center gap-3 px-4 py-2 text-left text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer"
              >
                <Trash2 class="w-5 h-5" />
                <span>Remove Wallet</span>
              </button>
            </div>
          </div>
        </div>
        
        <button 
          @click="navigateToSend" 
          class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-semibold py-2 px-4 rounded flex items-center gap-2 cursor-pointer"
        >
          <Send class="w-5 h-5" />
          <span class="hidden sm:inline">Send</span>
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
            ref="renameInputRef"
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
          <div class="flex items-center justify-between">
            <p class="text-[var(--qrl-dark)] dark:text-input-text font-mono text-sm break-all">{{ walletDetails?.seedPhrase || wallet?.seedPhrase }}</p>
            <button 
              @click="copySeedPhrase" 
              class="p-1 text-text-secondary hover:text-text-primary/80 dark:hover:text-text-primary/80 active:text-text-primary/60 dark:active:text-text-primary/60 hover:scale-110 active:scale-95 transition-all duration-150"
              title="Copy to clipboard"
            >
              <Copy class="w-4 h-4" />
            </button>
          </div>
        </div>
        <div class="flex justify-end space-x-3">
          <button 
            @click="showBackupModal = false" 
            class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-[var(--qrl-dark)] dark:text-text-primary font-semibold py-2 px-4 rounded border border-border-color"
          >
            Close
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
    
    <!-- QR Code Modal -->
    <div v-if="showQrCodeModal" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-[var(--qrl-dark)] dark:text-text-primary">Wallet QR Code</h2>
          <button 
            @click="showQrCodeModal = false" 
            class="p-2 text-[var(--qrl-dark)] dark:text-text-secondary hover:text-[var(--qrl-dark)]/80 dark:hover:text-text-primary transition-colors"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <div class="flex justify-center mb-4">
          <svg 
            width="256" 
            height="258" 
            viewBox="0 0 33.6 34.6" 
            class="rounded-lg border border-border-color"
          >
            <!-- QR Code area -->
            <rect
              x="8.4"
              y="8.4"
              width="16.8"
              height="16.8"
              fill="white"
              rx="1"
            />

            <!-- QR Code -->
            <g v-html="qrCodeSvg" transform="scale(0.66) translate(1,2)"></g>
          </svg>
        </div>
        <div class="text-center">
          <p class="text-[var(--qrl-dark)] dark:text-text-secondary mb-2">Scan this QR code to receive QRL</p>
          <p class="text-text-secondary text-sm break-all">{{ wallet?.address }}</p>
        </div>
      </div>
    </div>
    
    <!-- Message -->
    <Message 
      :show="showMessage"
      :message="message"
      :type="messageType"
      @close="showMessage = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, onUnmounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Send, History, Edit, Download, Trash2, X, MoreVertical, Copy } from 'lucide-vue-next'
import OtsKeysDisplay from '@/components/OtsKeysDisplay.vue'
import Message from '@/components/Message.vue'
import WalletIcon from '@/components/WalletIcon.vue'
import { useSettingsStore } from '@/stores/settings'
import QRCode from 'qrcode'
import ColoredIdentifier from '@/components/ColoredIdentifier.vue'
import { useWalletStore } from '@/stores/wallet'

interface WalletItem {
  id: string
  name: string
  address: string
  balance: number
  seedPhrase?: string
  otsKeysUsed?: number[]
}

interface WalletDetails {
  id: string
  name: string
  address: string
  balance: number
  seedPhrase?: string
  otsKeysUsed?: number[]
  isEncrypted?: boolean
}

const route = useRoute()
const router = useRouter()
const settingsStore = useSettingsStore()
const walletStore = useWalletStore()
const wallet = ref<WalletItem | null>(null)
const qrCodeSvg = ref('')
const walletDetails = ref<WalletDetails | null>(null)
const showToolsMenu = ref(false)
const showRenameModal = ref(false)
const showBackupModal = ref(false)
const showDeleteModal = ref(false)
const showQrCodeModal = ref(false)
const showMessage = ref(false)
const newWalletName = ref('')
const confirmDelete = ref(false)
const message = ref('')
const messageType = ref<'success' | 'error' | 'warning' | 'info'>('success')
const renameInputRef = ref<HTMLInputElement | null>(null)

// Generate QR code for the modal
const generateQrCode = async (address: string) => {
  try {
    const qrCode = await QRCode.toString(address, {
      type: 'svg',
      margin: 0,
      width: 24,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    })
    
    // Extract the SVG content
    const svgContent = qrCode
      .replace(/<svg[^>]*>/, '') // Remove SVG opening tag
      .replace(/<\/svg>/, '') // Remove SVG closing tag
      .replace(/width="[^"]*"/, '') // Remove width attribute
      .replace(/height="[^"]*"/, '') // Remove height attribute
      .replace(/viewBox="[^"]*"/, '') // Remove viewBox attribute
    
    qrCodeSvg.value = svgContent
  } catch (err) {
    console.error('Failed to generate QR code:', err)
  }
}

// Load wallet details
const loadWalletDetails = () => {
  const walletId = route.params.walletId as string
  if (!walletId) {
    router.push('/wallets')
    return
  }

  console.log('Loading wallet details for ID:', walletId)

  const foundWallet = walletStore.getWallet(walletId)
  if (foundWallet) {
    console.log('Found wallet:', foundWallet)
    wallet.value = foundWallet
    walletDetails.value = {
      id: foundWallet.id,
      name: foundWallet.name,
      address: foundWallet.address,
      balance: foundWallet.balance,
      seedPhrase: foundWallet.seedPhrase,
      otsKeysUsed: foundWallet.otsKeysUsed
    }
    console.log('Wallet details loaded:', walletDetails.value)
    generateQrCode(foundWallet.address)
    return
  }

  console.log('Wallet not found, redirecting to wallets screen')
  router.push('/wallets')
}

// Watch for changes in the wallet store
watch(() => walletStore.wallets, () => {
  loadWalletDetails()
}, { immediate: true })

// Update wallet name
const updateWalletName = (newName: string) => {
  if (walletDetails.value) {
    walletStore.updateWallet(walletDetails.value.id, { name: newName })
    walletDetails.value.name = newName
  }
}

// Expose methods to child components
defineExpose({
  updateWalletName,
  walletDetails
})

// Load settings when component mounts
onMounted(() => {
  // Load settings
  settingsStore.loadSettings()
  
  // Load wallet details
  loadWalletDetails()
  
  // Check if there's an action parameter in the URL
  checkForActionParameter()
  
  // Add click outside listener
  document.addEventListener('click', handleClickOutside)
  // Add keyboard event listener
  document.addEventListener('keydown', handleKeydown)
})

// Watch for settings changes
watch(() => settingsStore.showWalletQrCode, (newValue) => {
  if (wallet.value?.address && newValue) {
    generateQrCode(wallet.value.address)
  }
}, { immediate: true })

// Watch for settings changes
watch(() => settingsStore.showColoredWalletIds, () => {
  // Force re-render of WalletIcon when colored IDs setting changes
  if (wallet.value) {
    wallet.value = { ...wallet.value }
  }
}, { immediate: true })

// Watch for route changes to handle action parameters
watch(() => route.query.action, (newAction) => {
  if (newAction) {
    checkForActionParameter()
  }
})

// Watch for route changes to update wallet data
watch(() => route.params.walletId, (newWalletId) => {
  if (newWalletId) {
    loadWalletDetails()
  }
}, { immediate: true })

// Watch for modal visibility to focus input
watch(showRenameModal, async (isVisible) => {
  if (isVisible) {
    await nextTick()
    renameInputRef.value?.focus()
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
    // Get existing wallets from local storage
    const savedWallets = localStorage.getItem('qrl-wallets')
    if (savedWallets) {
      try {
        const wallets = JSON.parse(savedWallets)
        // Find and update the wallet
        const updatedWallets = wallets.map((w: WalletItem) => {
          if (w.id === wallet.value?.id) {
            return { ...w, name: newWalletName.value.trim() }
          }
          return w
        })
        // Save back to local storage
        localStorage.setItem('qrl-wallets', JSON.stringify(updatedWallets))
        // Update the local wallet reference
        wallet.value.name = newWalletName.value.trim()
        
        // Emit event to update parent component (WalletLayout)
        window.dispatchEvent(new CustomEvent('wallet-updated', {
          detail: {
            id: wallet.value.id,
            name: newWalletName.value.trim()
          }
        }))
      } catch (e) {
        console.error('Failed to update wallet name in storage:', e)
      }
    }
    showRenameModal.value = false
  }
}

const copySeedPhrase = () => {
  const seedPhrase = walletDetails.value?.seedPhrase || wallet.value?.seedPhrase
  console.log('Copying seed phrase:', seedPhrase)
  if (seedPhrase) {
    copyToClipboard(seedPhrase, 'mnemonic')
  } else {
    console.warn('No seed phrase found to copy')
  }
}

const deleteWallet = () => {
  if (wallet.value && confirmDelete.value) {
    // Get existing wallets from local storage
    const savedWallets = localStorage.getItem('qrl-wallets')
    if (savedWallets) {
      try {
        const wallets = JSON.parse(savedWallets)
        // Filter out the wallet to be deleted
        const updatedWallets = wallets.filter((w: WalletItem) => w.id !== wallet.value?.id)
        // Save back to local storage
        localStorage.setItem('qrl-wallets', JSON.stringify(updatedWallets))
      } catch (e) {
        console.error('Failed to update wallets in storage:', e)
      }
    }
    
    showDeleteModal.value = false
    router.push('/wallets')
  }
}

// Add copy to clipboard function
const copyToClipboard = async (text: string | undefined, type: 'address' | 'mnemonic') => {
  if (!text) return
  
  try {
    await navigator.clipboard.writeText(text)
    message.value = `${type === 'address' ? 'Address' : 'Seed phrase'} copied to clipboard`
    messageType.value = 'success'
    showMessage.value = true
  } catch (err) {
    console.error('Failed to copy: ', err)
    message.value = `Failed to copy ${type === 'address' ? 'address' : 'seed phrase'}`
    messageType.value = 'error'
    showMessage.value = true
  }
}

// Close tools menu when clicking outside
const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as HTMLElement
  if (!target.closest('.relative')) {
    showToolsMenu.value = false
  }
}

// Add keyboard event handler
const handleKeydown = (event: KeyboardEvent) => {
  if (showRenameModal.value) {
    if (event.key === 'Enter') {
      renameWallet()
    } else if (event.key === 'Escape') {
      showRenameModal.value = false
    }
  }
}

// Clean up event listeners
onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  document.removeEventListener('keydown', handleKeydown)
})
</script> 