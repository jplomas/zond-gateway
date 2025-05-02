<template>
  <div class="max-w-2xl mx-auto">
    <h1 class="text-3xl font-bold mb-8 text-text-primary">Import Wallet</h1>
    
    <div class="space-y-6">
      <!-- File Import Section -->
      <div 
        class="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors"
        :class="[
          hasFile ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/5' : 'border-border-color hover:border-[var(--accent-color)]'
        ]"
        @dragover.prevent
        @drop.prevent="handleFileDrop"
        @click="triggerFileInput"
      >
        <input 
          type="file" 
          ref="fileInput" 
          class="hidden" 
          accept=".txt,.json"
          @change="handleFileSelect"
        />
        <Upload class="w-12 h-12 mx-auto mb-4" :class="hasFile ? 'text-[var(--accent-color)]' : 'text-[var(--accent-color)]'" />
        <p v-if="!hasFile" class="text-lg text-text-primary">Drag and drop your wallet file here</p>
        <p v-else class="text-lg text-text-primary">File loaded: {{ fileName }}</p>
        <p v-if="!hasFile" class="text-sm text-text-secondary mt-2">or click to browse files</p>
        <p v-if="!hasFile" class="text-xs text-text-secondary mt-2">Supported formats: .txt, .json</p>
        <button 
          v-if="hasFile" 
          @click.stop="clearFile" 
          class="mt-4 text-sm text-[var(--accent-color)] hover:text-[var(--accent-color)]/80"
        >
          Clear file
        </button>
      </div>

      <!-- Selected Wallet Section -->
      <div v-if="selectedWallet" class="mt-6 space-y-4">
        <div class="p-4 bg-gray-50 dark:bg-bg-secondary rounded-lg border border-border-color">
          <h3 class="text-lg font-medium text-[var(--qrl-dark)] dark:text-text-primary mb-4">Selected Wallet</h3>
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-[var(--qrl-dark)] dark:text-text-secondary mb-2">Address</label>
              <code class="block bg-white dark:bg-input-bg text-[var(--qrl-dark)] dark:text-input-text rounded px-3 py-2 font-mono text-sm break-all border border-input-border">{{ selectedWallet.address }}</code>
            </div>
            <div>
              <label class="block text-sm font-medium text-[var(--qrl-dark)] dark:text-text-secondary mb-2">Tree Height</label>
              <p class="text-text-primary">{{ selectedWallet.height }}</p>
            </div>
          </div>
        </div>

        <div>
          <label for="walletName" class="block text-sm font-medium text-text-primary mb-2">
            Wallet Name (optional)
          </label>
          <input
            id="walletName"
            v-model="walletName"
            type="text"
            class="w-full p-3 rounded-lg border border-border-color bg-bg-secondary text-text-primary focus:ring-2 focus:ring-[var(--accent-color)] focus:border-transparent"
            placeholder="My Wallet"
          />
        </div>

        <button
          @click="importWallet"
          class="w-full py-3 px-4 bg-[var(--accent-color)] text-[var(--button-primary-text)] rounded-lg hover:bg-[var(--button-hover-bg)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="isLoading"
        >
          <span v-if="isLoading">Importing...</span>
          <span v-else>Import Wallet</span>
        </button>
      </div>

      <!-- Or Divider -->
      <div v-if="!hasFile" class="relative">
        <div class="absolute inset-0 flex items-center">
          <div class="w-full border-t border-border-color"></div>
        </div>
        <div class="relative flex justify-center text-sm">
          <span class="px-2 bg-bg-primary text-text-secondary">or</span>
        </div>
      </div>

      <!-- Direct Input Section -->
      <div v-if="!hasFile" class="space-y-4">
        <div>
          <label for="walletInput" class="block text-sm font-medium text-text-primary mb-2">
            Enter your hexseed or mnemonic phrase
          </label>
          <textarea
            id="walletInput"
            v-model="walletInput"
            class="w-full h-32 p-3 rounded-lg border border-border-color bg-bg-secondary text-text-primary focus:ring-2 focus:ring-[var(--accent-color)] focus:border-transparent"
            placeholder="Enter your hexseed or mnemonic phrase here..."
          ></textarea>
        </div>

        <div>
          <label for="walletName" class="block text-sm font-medium text-text-primary mb-2">
            Wallet Name (optional)
          </label>
          <input
            id="walletName"
            v-model="walletName"
            type="text"
            class="w-full p-3 rounded-lg border border-border-color bg-bg-secondary text-text-primary focus:ring-2 focus:ring-[var(--accent-color)] focus:border-transparent"
            placeholder="My Wallet"
          />
        </div>

        <button
          @click="importWallet"
          class="w-full py-3 px-4 bg-[var(--accent-color)] text-[var(--button-primary-text)] rounded-lg hover:bg-[var(--button-hover-bg)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="!isValidInput || isLoading"
        >
          <span v-if="isLoading">Importing...</span>
          <span v-else>Import Wallet</span>
        </button>
      </div>
    </div>

    <!-- Error Message -->
    <div v-if="error" class="mt-4 p-4 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg">
      {{ error }}
    </div>

    <!-- Loading Modal -->
    <div v-if="isLoading" class="fixed inset-0 z-[100]">
      <div class="absolute inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm"></div>
      <div class="absolute inset-0 flex items-center justify-center p-4">
        <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
          <div class="flex flex-col items-center space-y-4">
            <div class="spinner"></div>
            <p class="text-center text-[var(--qrl-dark)] dark:text-text-secondary">
              This may take a few moments. Please do not close the window.
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Wallet Selection Modal -->
    <div v-if="showWalletSelection" class="fixed inset-0 z-[100]">
      <div class="absolute inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm"></div>
      <div class="absolute inset-0 flex items-center justify-center p-4">
        <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-2xl w-full shadow-xl">
          <h2 class="text-xl font-semibold text-[var(--qrl-dark)] dark:text-text-primary mb-4">Select Wallet to Import</h2>
          <div class="space-y-4 max-h-96 overflow-y-auto">
            <div 
              v-for="(wallet, index) in availableWallets" 
              :key="index"
              class="p-4 border border-border-color rounded-lg hover:bg-gray-50 dark:hover:bg-bg-secondary cursor-pointer"
              @click="selectWallet(wallet)"
            >
              <div class="space-y-2">
                <div>
                  <label class="block text-sm font-medium text-[var(--qrl-dark)] dark:text-text-secondary mb-1">Address</label>
                  <code class="block bg-white dark:bg-input-bg text-[var(--qrl-dark)] dark:text-input-text rounded px-3 py-2 font-mono text-sm break-all border border-input-border">{{ wallet.address }}</code>
                </div>
                <div class="flex justify-between items-center">
                  <div>
                    <p class="text-sm text-text-secondary">Tree Height: {{ wallet.height }}</p>
                  </div>
                  <ChevronRight class="w-5 h-5 text-text-secondary" />
                </div>
              </div>
            </div>
          </div>
          <div class="mt-6 flex justify-end">
            <button 
              @click="showWalletSelection = false" 
              class="px-4 py-2 text-text-secondary hover:text-text-primary"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Password Prompt Modal -->
    <div v-if="showPasswordPrompt" class="fixed inset-0 z-[100]">
      <div class="absolute inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm"></div>
      <div class="absolute inset-0 flex items-center justify-center p-4">
        <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
          <div class="flex flex-col items-center space-y-4">
            <Lock class="w-12 h-12 text-[var(--accent-color)]" />
            <h2 class="text-xl font-semibold text-[var(--qrl-dark)] dark:text-text-primary">Enter Wallet Password</h2>
            <p class="text-center text-text-secondary">This wallet is encrypted. Please enter the password to decrypt it.</p>
            
            <!-- Add error message display -->
            <div v-if="error" class="w-full p-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg text-sm">
              {{ error }}
            </div>
            
            <div class="w-full space-y-4">
              <div>
                <label for="password" class="block text-sm font-medium text-[var(--qrl-dark)] dark:text-text-secondary mb-2">
                  Password
                </label>
                <div class="relative">
                  <input
                    id="password"
                    ref="passwordInput"
                    v-model="password"
                    :type="showPassword ? 'text' : 'password'"
                    class="w-full p-3 pr-10 rounded-lg border border-border-color bg-bg-secondary text-text-primary focus:ring-2 focus:ring-[var(--accent-color)] focus:border-transparent"
                    placeholder="Enter your password"
                    @keypress="handleKeyPress"
                  />
                  <button
                    @click="showPassword = !showPassword"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                    type="button"
                  >
                    <Eye v-if="!showPassword" class="w-5 h-5" />
                    <EyeOff v-else class="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div class="flex justify-end space-x-4">
                <button 
                  @click="showPasswordPrompt = false" 
                  class="px-4 py-2 text-text-secondary hover:text-text-primary"
                >
                  Cancel
                </button>
                <button
                  @click="handlePasswordSubmit"
                  class="px-4 py-2 bg-[var(--accent-color)] text-[var(--button-primary-text)] rounded-lg hover:bg-[var(--button-hover-bg)] transition-colors"
                >
                  Decrypt
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { Upload, ChevronRight, Lock, Eye, EyeOff } from 'lucide-vue-next'
import { useWalletStore } from '@/stores/wallet'
import { aes256 } from '../utils/crypto'

const router = useRouter()
const walletStore = useWalletStore()
const fileInput = ref<HTMLInputElement | null>(null)
const walletInput = ref('')
const walletName = ref('')
const error = ref('')
const isLoading = ref(false)
const hasFile = ref(false)
const fileName = ref('')
const showWalletSelection = ref(false)
const availableWallets = ref<any[]>([])
const selectedWallet = ref<any>(null)
const showPasswordPrompt = ref(false)
const password = ref('')
const encryptedWallet = ref<any>(null)
const passwordInput = ref<HTMLInputElement | null>(null)
const showPassword = ref(false)

const isValidInput = computed(() => {
  if (hasFile.value) return true
  if (!walletInput.value) return false
  
  // Stage 1: Remove any chars not valid in either hexseed or mnemonic
  const cleanedInput = walletInput.value
    .replace(/[^a-zA-Z0-9\s]/g, '') // Remove all punctuation and special chars
    .trim()

  // Stage 2: Normalize whitespace - ensure single spaces between words
  const normalizedInput = cleanedInput
    .split(/\s+/) // Split on any whitespace
    .filter(word => word.length > 0) // Remove empty strings
    .join(' ')

  // Stage 3: Determine if it's a hexseed or mnemonic
  // Check if it's a hexseed first (102 hex characters)
  const hexRegex = /^[0-9a-fA-F]{102}$/
  const potentialHex = normalizedInput.replace(/\s+/g, '')
  if (hexRegex.test(potentialHex)) {
    return true
  }

  // Check if it's a mnemonic (34 words)
  const words = normalizedInput.split(' ')
  if (words.length === 34) {
    // Ensure all words contain only letters
    return words.every(word => /^[a-zA-Z]+$/.test(word))
  }

  return false
})

const triggerFileInput = () => {
  fileInput.value?.click()
}

const handleFileDrop = (e: DragEvent) => {
  const file = e.dataTransfer?.files[0]
  if (file) {
    readFile(file)
  }
}

const handleFileSelect = (e: Event) => {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    readFile(file)
  }
}

const selectWallet = (wallet: any) => {
  console.log('Selecting wallet:', {
    address: wallet.address,
    encrypted: wallet.encrypted
  })

  // Create a clean wallet object with only the necessary fields
  selectedWallet.value = {
    address: wallet.address,
    height: wallet.height,
    mnemonic: wallet.mnemonic,
    hexseed: wallet.hexseed,
    pk: wallet.pk,
    encrypted: false
  }

  console.log('Selected wallet:', {
    address: selectedWallet.value.address,
    encrypted: selectedWallet.value.encrypted
  })

  showWalletSelection.value = false
}

const clearFile = () => {
  hasFile.value = false
  fileName.value = ''
  availableWallets.value = []
  selectedWallet.value = null
  walletInput.value = ''
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

interface Wallet {
  encrypted?: boolean;
  mnemonic?: string;
  address?: string;
  [key: string]: any;
}

const readFile = async (file: File) => {
  try {
    const content = await file.text()
    fileName.value = file.name
    hasFile.value = true
    
    try {
      const parsedContent = JSON.parse(content)
      // Handle JSON content
      if (Array.isArray(parsedContent)) {
        // Filter for unencrypted wallets
        const unencryptedWallets = parsedContent.filter((wallet: Wallet) => {
          return (
            wallet &&
            typeof wallet === 'object' &&
            !wallet.encrypted &&
            wallet.mnemonic &&
            typeof wallet.mnemonic === 'string' &&
            wallet.mnemonic.trim().split(/\s+/).length === 34
          )
        })

        if (unencryptedWallets.length > 0) {
          if (unencryptedWallets.length === 1) {
            // If there's only one wallet, select it directly
            selectWallet(unencryptedWallets[0])
          } else {
            // Show wallet selection modal for multiple wallets
            showWalletSelection.value = true
            availableWallets.value = unencryptedWallets
          }
        } else {
          // Check if any wallets are encrypted
          const hasEncryptedWallets = parsedContent.some((wallet: Wallet) => {
            return (
              wallet &&
              typeof wallet === 'object' &&
              wallet.encrypted &&
              wallet.mnemonic &&
              typeof wallet.mnemonic === 'string'
            )
          })

          if (hasEncryptedWallets) {
            // If we have encrypted wallets, set the first one as the input
            walletInput.value = parsedContent[0].mnemonic
            showPasswordPrompt.value = true
            encryptedWallet.value = parsedContent[0]
          } else {
            throw new Error('No valid wallets found in the file')
          }
        }
      } else if (
        parsedContent &&
        typeof parsedContent === 'object' &&
        !parsedContent.encrypted &&
        parsedContent.mnemonic &&
        typeof parsedContent.mnemonic === 'string' &&
        parsedContent.mnemonic.trim().split(/\s+/).length === 34
      ) {
        // Single unencrypted wallet - select it directly
        selectWallet(parsedContent)
      } else if (
        parsedContent &&
        typeof parsedContent === 'object' &&
        parsedContent.encrypted &&
        parsedContent.mnemonic &&
        typeof parsedContent.mnemonic === 'string'
      ) {
        // Single encrypted wallet
        walletInput.value = parsedContent.mnemonic
        showPasswordPrompt.value = true
        encryptedWallet.value = parsedContent
      } else {
        throw new Error('No valid wallets found in the file')
      }
    } catch (e) {
      // If it's not valid JSON, check if it's an encrypted mnemonic
      const words = content.trim().split(/\s+/)
      if (words.length === 34) {
        // It's a mnemonic, might be encrypted
        walletInput.value = content
        showPasswordPrompt.value = true
        encryptedWallet.value = { mnemonic: content, encrypted: true }
      } else {
        throw new Error('Invalid file format')
      }
    }
  } catch (err: unknown) {
    console.error('Error reading file:', err)
    error.value = err instanceof Error ? err.message : 'Failed to read file'
  }
}

const handlePasswordSubmit = async () => {
  try {
    if (!encryptedWallet.value || !password.value) {
      error.value = 'Password is required'
      return
    }

    // Clear any previous error
    error.value = ''

    console.log('Attempting to decrypt wallet...')
    
    // Create a new wallet object with decrypted fields
    const decryptedWallet = {
      ...encryptedWallet.value,
      encrypted: false
    }
    
    // Decrypt mnemonic
    if (decryptedWallet.encryptedMnemonic) {
      decryptedWallet.mnemonic = await aes256.decrypt(decryptedWallet.encryptedMnemonic, password.value)
    } else if (decryptedWallet.mnemonic) {
      decryptedWallet.mnemonic = await aes256.decrypt(decryptedWallet.mnemonic, password.value)
    }

    // Validate the decrypted mnemonic
    const words = decryptedWallet.mnemonic?.trim().split(/\s+/) || []
    if (words.length !== 34) {
      throw new Error('Invalid password: The decrypted mnemonic is not valid')
    }

    // Decrypt address
    if (decryptedWallet.encryptedAddress) {
      decryptedWallet.address = await aes256.decrypt(decryptedWallet.encryptedAddress, password.value)
    } else if (decryptedWallet.address) {
      decryptedWallet.address = await aes256.decrypt(decryptedWallet.address, password.value)
    }

    // Decrypt hexseed if present
    if (decryptedWallet.encryptedHexseed) {
      decryptedWallet.hexseed = await aes256.decrypt(decryptedWallet.encryptedHexseed, password.value)
    } else if (decryptedWallet.hexseed) {
      decryptedWallet.hexseed = await aes256.decrypt(decryptedWallet.hexseed, password.value)
    }

    // Decrypt private key if present
    if (decryptedWallet.encryptedPk) {
      decryptedWallet.pk = await aes256.decrypt(decryptedWallet.encryptedPk, password.value)
    } else if (decryptedWallet.pk) {
      decryptedWallet.pk = await aes256.decrypt(decryptedWallet.pk, password.value)
    }

    console.log('Successfully decrypted wallet:', {
      address: decryptedWallet.address,
      mnemonic: decryptedWallet.mnemonic ? 'present' : 'missing',
      hexseed: decryptedWallet.hexseed ? 'present' : 'missing',
      pk: decryptedWallet.pk ? 'present' : 'missing',
      encrypted: decryptedWallet.encrypted
    })

    // If we have multiple wallets in the file, show the selection modal
    if (Array.isArray(availableWallets.value) && availableWallets.value.length > 1) {
      // Update all wallets with decrypted data
      availableWallets.value = availableWallets.value.map(w => {
        if (w === encryptedWallet.value) {
          return decryptedWallet
        }
        return w
      })
      showWalletSelection.value = true
    } else {
      // Single wallet, select it directly
      selectWallet(decryptedWallet)
    }

    showPasswordPrompt.value = false
    password.value = ''
  } catch (err) {
    console.error('Decryption failed:', err)
    error.value = err instanceof Error ? err.message : 'Failed to decrypt wallet. Please check your password.'
  }
}

const handleKeyPress = (e: KeyboardEvent) => {
  if (e.key === 'Enter') {
    handlePasswordSubmit()
  }
}

const importWallet = async () => {
  try {
    error.value = ''
    isLoading.value = true
    
    // If no file is loaded and no wallet is selected, but the user has entered a valid mnemonic/hexseed, create a selectedWallet object
    if (!selectedWallet.value && !hasFile.value && isValidInput.value && walletInput.value) {
      selectedWallet.value = {
        mnemonic: walletInput.value.trim(),
        encrypted: false
      }
    }
    
    if (!selectedWallet.value) {
      error.value = 'No wallet selected'
      isLoading.value = false
      return
    }

    // Import the wallet
    const wallet = await walletStore.importWallet(selectedWallet.value.mnemonic, walletName.value)
    
    // Navigate to the new wallet
    router.push(`/wallet/${wallet.id}`)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to import wallet'
  } finally {
    isLoading.value = false
  }
}

// Add watch for showPasswordPrompt to focus input when modal opens
watch(showPasswordPrompt, (newValue) => {
  if (newValue) {
    // Use nextTick to ensure the input is rendered
    nextTick(() => {
      passwordInput.value?.focus()
    })
  }
})
</script>

<style>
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