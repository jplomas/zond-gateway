<template>
  <div class="max-w-2xl mx-auto">
    <div class="bg-card-bg rounded-xl p-6 border border-border-color">
      <h2 class="text-xl font-semibold text-text-primary mb-6">Send QRL</h2>
      
      <div class="space-y-6">
        <!-- Wallet Selection Dropdown -->
        <div>
          <label for="wallet" class="block text-sm font-medium text-text-secondary mb-2">
            From Wallet
          </label>
          <div class="relative">
            <select
              id="wallet"
              v-model="selectedWalletId"
              class="w-full bg-input-bg text-input-text rounded-lg px-4 py-3 focus:outline-none border border-input-border appearance-none pr-10"
            >
              <option value="" disabled>Select a wallet</option>
              <option 
                v-for="wallet in wallets" 
                :key="wallet.id" 
                :value="wallet.id"
              >
                {{ wallet.name }} ({{ wallet.shortAddress }}) - {{ wallet.balance }} QRL
              </option>
            </select>
            <div class="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
              <ChevronDown class="w-5 h-5 text-text-secondary" />
            </div>
          </div>
          
          <!-- OTS Keys Status -->
          <div v-if="selectedWallet" class="mt-2">
            <OtsKeysDisplay :ots-keys-used="selectedWallet.otsKeysUsed" />
          </div>
        </div>

        <!-- Amount Input -->
        <div>
          <label for="amount" class="block text-sm font-medium text-text-secondary mb-2">
            Amount
          </label>
          <div class="relative">
            <input
              type="number"
              id="amount"
              v-model="amount"
              class="w-full bg-input-bg text-input-text rounded-lg px-4 py-3 focus:outline-none border border-input-border [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              placeholder="0.00"
              min="0"
              step="0.000001"
            />
            <div class="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary">
              QRL
            </div>
          </div>
          <div v-if="selectedWallet" class="mt-1 text-sm text-text-secondary">
            Available: {{ selectedWallet.balance }} QRL
          </div>
        </div>

        <!-- Address Input -->
        <div>
          <label for="address" class="block text-sm font-medium text-text-secondary mb-2">
            Recipient Address
          </label>
          <input
            type="text"
            id="address"
            v-model="address"
            class="w-full bg-input-bg text-input-text rounded-lg px-4 py-3 focus:outline-none border border-input-border"
            placeholder="Q010500..."
          />
        </div>

        <!-- Send Button -->
        <button
          @click="handleSend"
          :disabled="!amount || !address || !selectedWalletId"
          class="w-full bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg px-4 py-3 flex items-center justify-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--button-hover-bg)] transition-colors"
        >
          <SendIcon class="w-5 h-5" />
          Send QRL
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Send as SendIcon, ChevronDown } from 'lucide-vue-next'
import OtsKeysDisplay from '@/components/OtsKeysDisplay.vue'

// Define wallet interface
interface WalletItem {
  id: string
  name: string
  address: string
  shortAddress: string
  balance: string
  otsKeysUsed: number[] // Percentage of usage for each OTS key (0-100)
}

const amount = ref('')
const address = ref('')
const selectedWalletId = ref('')
const wallets = ref<WalletItem[]>([])

// Computed property to get the selected wallet
const selectedWallet = computed(() => {
  return wallets.value.find(wallet => wallet.id === selectedWalletId.value)
})

// Load wallets from localStorage or use example data
onMounted(() => {
  // Load wallets from local storage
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
  
  // Select the first wallet by default if available
  if (wallets.value.length > 0) {
    selectedWalletId.value = wallets.value[0].id
  }
})

const handleSend = () => {
  // TODO: Implement actual send functionality
  console.log('Sending', amount.value, 'QRL to', address.value, 'from wallet', selectedWalletId.value)
}
</script>

<style scoped>
/* Custom styling for the select dropdown */
select {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.75rem center;
  background-size: 1.25rem;
  padding-right: 2.5rem;
}

/* Custom scrollbar for the OTS keys container */
.overflow-x-auto::-webkit-scrollbar {
  height: 4px;
}

.overflow-x-auto::-webkit-scrollbar-track {
  background: var(--bg-secondary);
  border-radius: 2px;
}

.overflow-x-auto::-webkit-scrollbar-thumb {
  background: var(--border-color);
  border-radius: 2px;
}

.overflow-x-auto::-webkit-scrollbar-thumb:hover {
  background: var(--text-secondary);
}

/* Grid layout for OTS keys */
.grid-rows-4 {
  grid-template-rows: repeat(4, minmax(0, 1fr));
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: min-content;
}
</style> 