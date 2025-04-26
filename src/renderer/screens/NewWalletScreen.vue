<template>
  <div class="max-w-2xl mx-auto">
    <div class="bg-card-bg rounded-xl p-6 border border-border-color">
      <h2 class="text-xl font-semibold text-text-primary mb-6">Create New Wallet</h2>
      
      <div class="space-y-6">
        <!-- Tree Height Selection -->
        <div>
          <label for="treeHeight" class="block text-sm font-medium text-text-secondary mb-2">
            Tree Height
          </label>
          <div class="relative">
            <select
              id="treeHeight"
              v-model="treeHeight"
              class="w-full bg-input-bg text-input-text rounded-lg px-4 py-3 focus:outline-none border border-input-border appearance-none pr-10"
            >
              <option v-for="height in treeHeightOptions" :key="height.value" :value="height.value">
                {{ height.label }}
              </option>
            </select>
            <div class="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <ChevronDown class="w-5 h-5 text-text-secondary" />
            </div>
          </div>
          <p class="mt-1 text-sm text-text-secondary">
            Higher tree height provides more security but requires more storage and processing power.
          </p>
          <div v-if="treeHeight >= 12" class="mt-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p class="text-sm text-red-600 dark:text-red-400">
              ⚠️ Warning: A tree height of {{ treeHeight }} may take several minutes to generate.
              For faster generation, consider using a lower tree height.
            </p>
          </div>
        </div>

        <!-- Hash Function Selection -->
        <div>
          <label for="hashFunction" class="block text-sm font-medium text-text-secondary mb-2">
            Hash Function
          </label>
          <div class="relative">
            <select
              id="hashFunction"
              v-model="hashFunction"
              class="w-full bg-input-bg text-input-text rounded-lg px-4 py-3 focus:outline-none border border-input-border appearance-none pr-10"
            >
              <option v-for="func in hashFunctionOptions" :key="func.value" :value="func.value">
                {{ func.label }}
              </option>
            </select>
            <div class="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <ChevronDown class="w-5 h-5 text-text-secondary" />
            </div>
          </div>
          <p class="mt-1 text-sm text-text-secondary">
            The cryptographic hash function used for the XMSS tree.
          </p>
        </div>

        <!-- Wallet Title -->
        <div>
          <label for="walletTitle" class="block text-sm font-medium text-text-secondary mb-2">
            Wallet Title (Optional)
          </label>
          <input
            id="walletTitle"
            v-model="walletTitle"
            type="text"
            class="w-full bg-input-bg text-input-text rounded-lg px-4 py-3 focus:outline-none border border-input-border"
            placeholder="New Wallet"
          />
          <p class="mt-1 text-sm text-text-secondary">
            A friendly name for your wallet. If left blank, it will be named "New Wallet".
          </p>
        </div>

        <!-- Password Protection -->
        <div>
          <label for="password" class="block text-sm font-medium text-text-secondary mb-2">
            Password (Optional)
          </label>
          <input
            type="password"
            id="password"
            v-model="password"
            class="w-full bg-input-bg text-input-text rounded-lg px-4 py-3 focus:outline-none border border-input-border"
            placeholder="Leave blank for no encryption"
          />
          <p class="mt-1 text-sm text-text-secondary">
            Your wallet will be encrypted with AES-256 if a password is provided.
          </p>
        </div>

        <!-- Create Wallet Button -->
        <button
          @click="handleCreateWallet"
          :disabled="isCreating"
          class="w-full bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg px-4 py-3 flex items-center justify-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--button-hover-bg)] transition-colors"
        >
          <component :is="isCreating ? Loader : PlusCircle" class="w-5 h-5" :class="{ 'animate-spin': isCreating }" />
          {{ isCreating ? 'Creating Wallet...' : 'Create Wallet' }}
        </button>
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

  <!-- Loading Overlay -->
  <div v-if="isCreating" class="fixed inset-0 z-[100]">
    <div class="absolute inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm"></div>
    <div class="absolute inset-0 flex items-center justify-center p-4">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
        <h2 class="text-xl font-semibold text-[var(--qrl-dark)] dark:text-text-primary mb-4">Generating QRL Wallet</h2>
        <div class="flex justify-center mb-4">
          <div class="spinner"></div>
        </div>
        <p class="text-center text-[var(--qrl-dark)] dark:text-text-secondary">
          This may take some time, especially for higher tree heights...
        </p>
      </div>
    </div>
  </div>

  <!-- Full-page Modal for Wallet Details -->
  <div v-if="walletCreated" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
    <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-2xl w-full shadow-xl">
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-xl font-semibold text-[var(--qrl-dark)] dark:text-text-primary">Wallet Created Successfully!</h2>
        <button 
          @click="closeModal" 
          class="p-2 text-[var(--qrl-dark)] dark:text-text-secondary hover:text-[var(--qrl-dark)]/80 dark:hover:text-text-primary transition-colors"
        >
          <X class="w-5 h-5" />
        </button>
      </div>
      
      <div class="space-y-6">
        <div class="p-4 bg-gray-50 dark:bg-bg-secondary rounded-lg border border-border-color">
          <h3 class="text-lg font-medium text-[var(--qrl-dark)] dark:text-text-primary mb-4">Your New QRL Wallet</h3>
          
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-[var(--qrl-dark)] dark:text-text-secondary mb-2">Address</label>
              <div class="flex items-center gap-2">
                <code class="flex-1 bg-white dark:bg-input-bg text-[var(--qrl-dark)] dark:text-input-text rounded px-3 py-2 font-mono text-sm break-all border border-input-border">{{ walletAddress }}</code>
                <button 
                  @click="copyToClipboard(walletAddress, 'address')"
                  class="p-2 text-[var(--qrl-dark)] dark:text-text-secondary hover:text-[var(--qrl-dark)]/60 dark:hover:text-text-primary/80 active:text-[var(--qrl-dark)]/40 dark:active:text-text-primary/60 hover:scale-110 active:scale-95 transition-all duration-150"
                  title="Copy to clipboard"
                >
                  <Copy class="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <div>
              <label class="block text-sm font-medium text-[var(--qrl-dark)] dark:text-text-secondary mb-2">Seed Phrase</label>
              <div class="flex items-center gap-2">
                <code class="flex-1 bg-white dark:bg-input-bg text-[var(--qrl-dark)] dark:text-input-text rounded px-3 py-2 font-mono text-sm break-all border border-input-border">{{ seedPhrase }}</code>
                <button 
                  @click="copyToClipboard(seedPhrase, 'mnemonic')"
                  class="p-2 text-[var(--qrl-dark)] dark:text-text-secondary hover:text-[var(--qrl-dark)]/60 dark:hover:text-text-primary/80 active:text-[var(--qrl-dark)]/40 dark:active:text-text-primary/60 hover:scale-110 active:scale-95 transition-all duration-150"
                  title="Copy to clipboard"
                >
                  <Copy class="w-5 h-5" />
                </button>
              </div>
              <p class="mt-2 text-sm text-[var(--error-color)]">
                <AlertTriangle class="w-4 h-4 inline mr-1" />
                Save this seed phrase securely. You will need it to recover your wallet.
              </p>
            </div>
          </div>
        </div>
        
        <div class="flex justify-end gap-3">
          <button
            @click="closeModal"
            class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-[var(--qrl-dark)] dark:text-text-primary rounded-lg px-4 py-2 flex items-center gap-2 font-medium border border-border-color transition-colors"
          >
            <X class="w-5 h-5" />
            Close
          </button>
          <button
            @click="goToWallet"
            class="bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg px-4 py-2 flex items-center gap-2 font-medium hover:bg-[var(--button-hover-bg)] transition-colors"
          >
            <Wallet class="w-5 h-5" />
            Go to Wallet
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { PlusCircle, Loader, Copy, Wallet, X, AlertTriangle, ChevronDown } from 'lucide-vue-next'
import { createWallet as createQRLWallet, encryptWallet } from '@/services/qrllib'
import Message from '@/components/Message.vue'
import { useWalletStore } from '@/stores/wallet'

const router = useRouter()
const walletStore = useWalletStore()

// Tree height options (8-16 are common values)
const treeHeightOptions = [
  { value: 8, label: 'Tree Height: 8, Signatures: 256' },
  { value: 10, label: 'Tree Height: 10, Signatures: 1,024' },
  { value: 12, label: 'Tree Height: 12, Signatures: 4,096' },
  { value: 14, label: 'Tree Height: 14, Signatures: 16,384' },
  { value: 16, label: 'Tree Height: 16, Signatures: 65,536' }
]
const treeHeight = ref(8)

// Wallet title
const walletTitle = ref('')

// Hash function options
const hashFunctionOptions = [
  { value: 'SHAKE_128', label: 'SHAKE-128' },
  { value: 'SHAKE_256', label: 'SHAKE-256' },
  { value: 'SHA2_256', label: 'SHA2-256' }
]
const hashFunction = ref('SHA2_256')

// Password for encryption
const password = ref('')

// Wallet creation state
const isCreating = ref(false)
const walletCreated = ref(false)
const walletAddress = ref('')
const seedPhrase = ref('')

const showMessage = ref(false)
const message = ref('')
const messageType = ref<'success' | 'error' | 'warning' | 'info'>('success')

declare global {
  interface Window {
    electron: {
      ipcRenderer: {
        invoke: (channel: string, ...args: any[]) => Promise<any>
      }
    }
  }
}

const handleCreateWallet = async () => {
  try {
    console.log('Starting wallet creation...')
    isCreating.value = true
    
    console.log('Checking QRLLIB availability:', window.QRLLIB)
    console.log('Tree height:', treeHeight.value)
    console.log('Hash function:', hashFunction.value)
    
    const wallet = await createQRLWallet(
      treeHeight.value,
      hashFunction.value
    )
    console.log('Wallet created successfully:', wallet)

    if (password.value) {
      console.log('Encrypting wallet with password...')
      const encryptedWallet = await encryptWallet(wallet, password.value)
      console.log('Wallet encrypted successfully')
      // Store encrypted wallet in secure storage
      await window.electron.ipcRenderer.invoke('store-wallet', {
        address: wallet.address,
        encryptedData: encryptedWallet
      })
    }

    // Store wallet details
    walletAddress.value = wallet.address
    seedPhrase.value = wallet.mnemonic
    walletCreated.value = true

    // Save wallet to store
    const walletItem = {
      id: `wallet-${Date.now()}`, // Generate unique ID
      name: walletTitle.value.trim() || 'New Wallet', // Use provided title or default
      address: wallet.address,
      shortAddress: `${wallet.address.slice(0, 6)}...${wallet.address.slice(-6)}`,
      balance: 0, // Initial balance
      seedPhrase: wallet.mnemonic, // Store the seed phrase
      otsKeysUsed: Array(2 ** wallet.treeHeight).fill(0), // Initialize OTS keys as unused (2^treeHeight)
      treeHeight: wallet.treeHeight,
      hashFunction: wallet.hashFunction,
      createdAt: Date.now()
    }

    walletStore.addWallet(walletItem)
  } catch (error) {
    console.error('Failed to create wallet:', error)
    showMessage.value = true
    message.value = 'Failed to create wallet. Please try again.'
    messageType.value = 'error'
  } finally {
    isCreating.value = false
  }
}

// Copy to clipboard function
const copyToClipboard = async (text: string, type: 'address' | 'mnemonic') => {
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

// Close modal function
const closeModal = () => {
  walletCreated.value = false
}

// Navigate to wallet screen
const goToWallet = () => {
  // Get the ID of the newly created wallet from local storage
  const savedWallets = localStorage.getItem('qrl-wallets')
  if (savedWallets) {
    try {
      const wallets = JSON.parse(savedWallets)
      // Find the most recently created wallet (should be the one we just created)
      const newestWallet = wallets[wallets.length - 1]
      if (newestWallet) {
        router.push(`/wallet/${newestWallet.id}`)
        return
      }
    } catch (e) {
      console.error('Failed to find newly created wallet:', e)
    }
  }
  // Fallback to wallets screen if something goes wrong
  router.push('/wallets')
}
</script>

<style>
/* Custom styling for select elements */
select {
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
}

/* Spinner styles */
.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid var(--accent-color);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style> 