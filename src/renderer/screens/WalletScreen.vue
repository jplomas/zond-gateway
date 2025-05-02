<template>
  <div class="flex flex-col h-full">
    <div class="flex-1">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold text-text-primary flex items-center gap-2">
          Your Wallets
          <button @click="refreshAllBalances(true)" :disabled="isRefreshingBalances" class="ml-2 p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors" title="Refresh all balances">
            <RefreshCw :class="['w-5 h-5', isRefreshingBalances ? 'animate-spin' : '']" />
          </button>
        </h1>
        <button 
          @click="navigateToNewWallet" 
          class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-semibold py-2 px-4 rounded-lg flex items-center gap-2"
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
          class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] font-semibold py-2 px-6 rounded-lg flex items-center gap-2 mx-auto"
        >
          <PlusCircle class="w-5 h-5" />
          <span>Create Wallet</span>
        </button>
      </div>
      
      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <p class="text-text-secondary text-sm">{{ shortenAddress(wallet.address, 20) }}</p>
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
              class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] text-sm font-medium py-1 px-3 rounded-lg flex items-center gap-1"
            >
              <Send class="w-4 h-4" />
              <span>Send</span>
            </button>
            <button 
              @click.stop="showWalletOptions(wallet)" 
              class="bg-gray-700 hover:bg-gray-600 text-white text-sm font-medium py-1 px-3 rounded-lg flex items-center gap-1"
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
import { useWalletStore } from '@/stores/wallet'
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  PlusCircle,
  Wallet,
  Send,
  MoreVertical,
  Edit,
  Download,
  Trash2,
  RefreshCw,
} from 'lucide-vue-next'
import OtsKeysDisplay from '@/components/OtsKeysDisplay.vue'
import BigNumber from 'bignumber.js'
import { useNetworkStore } from '@/stores/network'
import { useToastStore } from '@/stores/toast'
import { decimalToBinary } from '@/utils/crypto'
import { hexString } from '@theqrl/validate-qrl-address'

interface WalletItem {
  id: string
  name: string
  address: string
  balance: number
  seedPhrase?: string
  otsKeysUsed?: boolean[]
  treeHeight?: number
}

const router = useRouter()
const wallets = ref<WalletItem[]>([])
const showOptionsModal = ref(false)
const selectedWallet = ref<WalletItem | null>(null)
const walletStore = useWalletStore()
const networkStore = useNetworkStore()
const toastStore = useToastStore()
const isRefreshingBalances = ref(false)
const refreshProgress = ref({ current: 0, total: 0 })

// Utility function to shorten address
const shortenAddress = (address: string, length = 20) => {
  if (!address) return ''
  const start = address.slice(0, 6)
  const end = address.slice(-length)
  return `${start}...${end}`
}

// Watch for changes in the wallet store
watch(
  () => walletStore.wallets,
  newWallets => {
    wallets.value = newWallets
  },
  { immediate: true }
)

// Sequentially refresh all wallet balances
const refreshAllBalances = async (force = false) => {
  isRefreshingBalances.value = true
  refreshProgress.value = { current: 0, total: wallets.value.length }
  for (let i = 0; i < wallets.value.length; i++) {
    const wallet = wallets.value[i]
    refreshProgress.value.current = i + 1
    if (!walletStore.shouldUpdateBalance(wallet.id, force)) {
      continue
    }
    try {
      const baseUrl = networkStore.getApiUrl()
      const isCustom = networkStore.networkType === 'custom'
      const balanceUrl = isCustom
        ? `${baseUrl}/GetOptimizedAddressState`
        : `${baseUrl}/grpc/${networkStore.networkType}/GetOptimizedAddressState`
      const response = await fetch(balanceUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: wallet.address })
      })
      if (!response.ok) throw new Error('Failed to fetch balance')
      const data = await response.json()
      if (!data.state || typeof data.state.balance === 'undefined') throw new Error('Invalid response from node')
      const balanceQRL = new BigNumber(data.state.balance).dividedBy(1e9).toNumber()
      // --- OTS STATUS FETCH ---
      const otsUrl = isCustom
        ? `${baseUrl}/GetOTS`
        : `${baseUrl}/grpc/${networkStore.networkType}/GetOTS`
      const otsResponse = await fetch(otsUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: wallet.address,
          page_from: 1,
          page_count: 1,
          unused_ots_index_from: 0
        })
      })
      if (!otsResponse.ok) throw new Error('Failed to fetch OTS status')
      const otsData = await otsResponse.json()
      let newOtsBitfield: boolean[] = []
      let thisOtsBitfield: any[] = []
      if (otsData.ots_bitfield_by_page && otsData.ots_bitfield_by_page[0]?.ots_bitfield !== undefined) {
        thisOtsBitfield = otsData.ots_bitfield_by_page[0].ots_bitfield
      }
      // Get tree height from address using hexString
      let totalSignatures = 0
      const addressInfo = hexString(wallet.address)
      if (wallet.treeHeight) {
        totalSignatures = 2 ** wallet.treeHeight
      } else if (addressInfo.sig && typeof addressInfo.sig.height === 'number') {
        totalSignatures = 2 ** addressInfo.sig.height
      } else {
        totalSignatures = thisOtsBitfield.length * 8
      }
      console.log('OTS bitfield raw for wallet', wallet.id, thisOtsBitfield)
      thisOtsBitfield.forEach((item: any, index: number) => {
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
      console.log('Parsed OTS boolean array for wallet', wallet.id, newOtsBitfield)
      walletStore.updateWallet(wallet.id, { balance: balanceQRL, otsKeysUsed: [...newOtsBitfield] })
      // Force wallets array to a new reference to guarantee reactivity
      wallets.value = [...walletStore.wallets]
    } catch (err) {
      toastStore.showToast(`Failed to fetch balance or OTS for ${wallet.name || wallet.address}`, 'error')
      console.error(`[WalletScreen] Failed to fetch balance or OTS for ${wallet.name || wallet.address}:`, err)
    }
  }
  isRefreshingBalances.value = false
  toastStore.showToast('All balances and OTS up to date', 'success')
}

onMounted(() => {
  walletStore.loadWallets()
  // Start background refresh after loading wallets
  setTimeout(() => {
    refreshAllBalances()
  }, 0)
})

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

// Add a new wallet
const addWallet = (wallet: WalletItem) => {
  walletStore.addWallet(wallet)
}

// Update a wallet
const updateWallet = (wallet: WalletItem) => {
  walletStore.updateWallet(wallet.id, wallet)
}

// Delete a wallet
const deleteWallet = (wallet: WalletItem) => {
  walletStore.deleteWallet(wallet.id)
}

// Expose methods to child components
defineExpose({
  addWallet,
  updateWallet,
  deleteWallet,
  wallets,
})
</script> 