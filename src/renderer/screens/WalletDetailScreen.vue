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
        <h2 class="text-lg font-semibold text-text-primary mb-2 flex items-center gap-2">
          Balance
          <button @click="fetchWalletBalance(true)" :disabled="isBalanceLoading" class="ml-2 p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors">
            <RefreshCw v-if="!isBalanceLoading" class="w-4 h-4" />
            <Loader v-else class="w-4 h-4 animate-spin" />
          </button>
        </h2>
        <p class="text-3xl font-bold text-text-primary">{{ walletDetails?.balance ?? '0.00' }} QRL</p>
      </div>
      
      <!-- OTS Keys Display -->
      <div v-if="walletDetails?.otsKeysUsed" class="bg-bg-secondary rounded-lg p-6 mb-6 border border-border-color">
        <h2 class="text-lg font-semibold text-text-primary mb-2">OTS Keys</h2>
        <OtsKeysDisplay :ots-keys-used="walletDetails.otsKeysUsed" />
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
          <div class="flex items-center justify-between gap-2">
            <p class="text-[var(--qrl-dark)] dark:text-input-text font-mono text-sm break-all">{{ walletDetails?.seedPhrase || wallet?.seedPhrase }}</p>
            <button 
              @click="copySeedPhrase" 
              class="p-1 text-[var(--qrl-dark)] dark:text-text-secondary hover:text-[var(--qrl-dark)]/60 dark:hover:text-text-primary/80 active:text-[var(--qrl-dark)]/40 dark:active:text-text-primary/60 hover:scale-110 active:scale-95 transition-all duration-150"
              title="Copy mnemonic to clipboard"
            >
              <Copy class="w-5 h-5" />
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
  </div>
</template>

<script setup lang="ts">
import { useSettingsStore } from '@/stores/settings'
import { useWalletStore } from '@/stores/wallet'
import QRCode from 'qrcode'
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WalletIcon from '@/components/WalletIcon.vue'
import ColoredIdentifier from '@/components/ColoredIdentifier.vue'
import OtsKeysDisplay from '@/components/OtsKeysDisplay.vue'
import {
  Edit,
  Copy,
  History,
  MoreVertical,
  Download,
  Trash2,
  Send,
  X,
  RefreshCw,
  Loader,
} from 'lucide-vue-next'
import { useToastStore } from '@/stores/toast'
import BigNumber from 'bignumber.js'
import { useNetworkStore } from '@/stores/network'
import { decimalToBinary } from '@/utils/crypto'
import { hexString } from '@theqrl/validate-qrl-address'

interface WalletItem {
  id: string
  name: string
  address: string
  balance: number
  seedPhrase?: string
  otsKeysUsed?: boolean[]
}

interface WalletDetails {
  id: string
  name: string
  address: string
  balance: number
  seedPhrase?: string
  otsKeysUsed?: boolean[]
  isEncrypted?: boolean
  treeHeight?: number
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
const newWalletName = ref('')
const confirmDelete = ref(false)
const toastStore = useToastStore()
const renameInputRef = ref<HTMLInputElement | null>(null)
const networkStore = useNetworkStore()
const isBalanceLoading = ref(false)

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
        light: '#ffffff',
      },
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
      otsKeysUsed: foundWallet.otsKeysUsed,
      treeHeight: foundWallet.treeHeight,
    }
    console.log('Wallet details loaded:', walletDetails.value)
    generateQrCode(foundWallet.address)
    return
  }

  console.log('Wallet not found, redirecting to wallets screen')
  router.push('/wallets')
}

// Watch for changes in the wallet store
watch(
  () => walletStore.wallets,
  () => {
    loadWalletDetails()
  },
  { immediate: true }
)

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
  walletDetails,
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
watch(
  () => settingsStore.showWalletQrCode,
  newValue => {
    if (wallet.value?.address && newValue) {
      generateQrCode(wallet.value.address)
    }
  },
  { immediate: true }
)

// Watch for settings changes
watch(
  () => settingsStore.showColoredWalletIds,
  () => {
    // Force re-render of WalletIcon when colored IDs setting changes
    if (wallet.value) {
      wallet.value = { ...wallet.value }
    }
  },
  { immediate: true }
)

// Watch for route changes to handle action parameters
watch(
  () => route.query.action,
  newAction => {
    if (newAction) {
      checkForActionParameter()
    }
  }
)

// Watch for route changes to update wallet data
watch(
  () => route.params.walletId,
  newWalletId => {
    if (newWalletId) {
      loadWalletDetails()
    }
  },
  { immediate: true }
)

// Watch for modal visibility to focus input
watch(showRenameModal, async isVisible => {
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
        window.dispatchEvent(
          new CustomEvent('wallet-updated', {
            detail: {
              id: wallet.value.id,
              name: newWalletName.value.trim(),
            },
          })
        )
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
        const updatedWallets = wallets.filter(
          (w: WalletItem) => w.id !== wallet.value?.id
        )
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
const copyToClipboard = async (
  text: string | undefined,
  type: 'address' | 'mnemonic'
) => {
  if (!text) return

  try {
    await navigator.clipboard.writeText(text)
    toastStore.showToast(`${type === 'address' ? 'Address' : 'Seed phrase'} copied to clipboard`, 'success')
  } catch (err) {
    console.error('Failed to copy: ', err)
    toastStore.showToast(`Failed to copy ${type === 'address' ? 'address' : 'seed phrase'}`, 'error')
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

// Update fetchWalletBalance to accept a force parameter (default false)
const fetchWalletBalance = async (force = false) => {
  if (!walletDetails.value?.address) return
  // Only skip if not forced and lastBalanceUpdate is recent
  const walletId = walletDetails.value.id
  if (!force && walletStore && typeof walletStore.shouldUpdateBalance === 'function') {
    if (!walletStore.shouldUpdateBalance(walletId, false)) {
      return
    }
  }
  isBalanceLoading.value = true
  try {
    console.log('[WalletDetail] Fetching wallet balance...')
    const baseUrl = networkStore.getApiUrl()
    const isCustom = networkStore.networkType === 'custom'
    const balanceUrl = isCustom
      ? `${baseUrl}/GetOptimizedAddressState`
      : `${baseUrl}/grpc/${networkStore.networkType}/GetOptimizedAddressState`
    console.log(`[WalletDetail] Fetching from: ${balanceUrl}`)
    const response = await fetch(balanceUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address: walletDetails.value.address })
    })
    console.log('[WalletDetail] Response status:', response.status)
    if (!response.ok) throw new Error('Failed to fetch balance')
    const data = await response.json()
    console.log('[WalletDetail] Response data:', data)
    if (!data.state || typeof data.state.balance === 'undefined') throw new Error('Invalid response from node')
    // Convert Shor to QRL
    const balanceQRL = new BigNumber(data.state.balance).dividedBy(1e9).toNumber()
    walletDetails.value.balance = balanceQRL
    // Update lastBalanceUpdate in store
    if (walletStore && typeof walletStore.updateWallet === 'function') {
      walletStore.updateWallet(walletId, { balance: balanceQRL })
    }
    console.log(`[WalletDetail] Balance updated: ${balanceQRL} QRL`)
    // --- OTS STATUS FETCH ---
    const otsUrl = isCustom
      ? `${baseUrl}/GetOTS`
      : `${baseUrl}/grpc/${networkStore.networkType}/GetOTS`
    const otsResponse = await fetch(otsUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        address: walletDetails.value.address,
        page_from: 1,
        page_count: 1,
        unused_ots_index_from: 0
      })
    })
    if (!otsResponse.ok) throw new Error('Failed to fetch OTS status')
    const otsData = await otsResponse.json()
    // Parse OTS bitfield (first page only)
    let newOtsBitfield: boolean[] = []
    let thisOtsBitfield: any[] = []
    if (otsData.ots_bitfield_by_page && otsData.ots_bitfield_by_page[0]?.ots_bitfield !== undefined) {
      thisOtsBitfield = otsData.ots_bitfield_by_page[0].ots_bitfield
    }
    console.log('OTS bitfield raw:', thisOtsBitfield)
    // Get tree height from address using hexString
    let totalSignatures = 0
    const addressInfo = hexString(walletDetails.value.address)
    if (walletDetails.value.treeHeight) {
      totalSignatures = 2 ** walletDetails.value.treeHeight
    } else if (addressInfo.sig && typeof addressInfo.sig.height === 'number') {
      totalSignatures = 2 ** addressInfo.sig.height
    } else {
      totalSignatures = thisOtsBitfield.length * 8
    }
    thisOtsBitfield.forEach((item, index) => {
      let byte = 0
      if (typeof item === 'string') {
        // Try base64 decode, fallback to hex decode
        try {
          const bytes = Uint8Array.from(atob(item), c => c.charCodeAt(0))
          byte = bytes[0]
        } catch (e) {
          // Not base64, try hex
          if (/^[0-9a-fA-F]+$/.test(item) && item.length <= 2) {
            byte = Number.parseInt(item, 16)
          } else {
            byte = 0
          }
        }
      } else if (typeof item === 'number') {
        byte = item
      } else if (item instanceof Uint8Array) {
        byte = item[0]
      } else if (item && typeof item === 'object' && item.type === 'Buffer' && Array.isArray(item.data)) {
        byte = item.data[0]
      } else {
        byte = 0
      }
      const thisBinary = decimalToBinary(byte)
      const startIndex = index * 8
      for (let i = 0; i < 8; i += 1) {
        const thisOtsIndex = startIndex + i
        if (thisOtsIndex < totalSignatures) {
          newOtsBitfield[thisOtsIndex] = !!thisBinary[i]
        }
      }
    })
    if (newOtsBitfield.length > totalSignatures) {
      newOtsBitfield = newOtsBitfield.slice(0, totalSignatures)
    }
    console.log('Parsed OTS boolean array:', newOtsBitfield)
    walletDetails.value = { ...walletDetails.value, otsKeysUsed: newOtsBitfield }
    walletStore.updateWallet(walletId, { otsKeysUsed: newOtsBitfield })
    if (force) {
      toastStore.showToast('Balance and OTS status updated', 'success')
    }
  } catch (err) {
    toastStore.showToast('Failed to fetch wallet balance or OTS status', 'error')
    console.error('[WalletDetail] Failed to fetch wallet balance or OTS status:', err)
  } finally {
    isBalanceLoading.value = false
    console.log('[WalletDetail] Fetch wallet balance complete.')
  }
}

// Fetch balance on mount and when wallet changes
watch(
  () => walletDetails.value?.address,
  (address) => {
    if (address) fetchWalletBalance()
  },
  { immediate: true }
)
</script> 