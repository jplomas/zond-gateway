<template>
  <div class="flex flex-col h-full">
    <div class="flex-1 p-6">
      <h1 class="text-2xl font-bold text-white mb-6">Dashboard</h1>
      
      <!-- Wallet Overview -->
      <div class="mb-8">
        <h2 class="text-lg font-semibold text-white mb-4">Your Wallets</h2>
        <div v-if="wallets.length === 0" class="bg-gray-800 rounded-lg p-6 text-center">
          <p class="text-gray-400 mb-4">You don't have any wallets yet.</p>
          <button 
            @click="navigateToNewWallet" 
            class="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded"
          >
            Create Wallet
          </button>
        </div>
        <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div 
            v-for="wallet in wallets" 
            :key="wallet.id" 
            class="bg-gray-800 rounded-lg p-4 cursor-pointer hover:bg-gray-700 transition-colors"
            @click="navigateToWalletDetail(wallet.id)"
          >
            <div class="flex justify-between items-start">
              <div>
                <h3 class="text-white font-medium">{{ wallet.name || 'Unnamed Wallet' }}</h3>
                <p class="text-gray-400 text-sm truncate">{{ wallet.address }}</p>
              </div>
              <div class="text-right">
                <p class="text-white font-bold">{{ wallet.balance }} QRL</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Recent Activity -->
      <div class="mb-8">
        <h2 class="text-lg font-semibold text-white mb-4">Recent Activity</h2>
        <div v-if="recentTransactions.length === 0" class="bg-gray-800 rounded-lg p-6 text-center">
          <p class="text-gray-400">No recent transactions</p>
        </div>
        <div v-else class="bg-gray-800 rounded-lg overflow-hidden">
          <div v-for="(tx, index) in recentTransactions" :key="tx.id" class="p-4 border-b border-gray-700 last:border-b-0">
            <div class="flex justify-between items-center">
              <div>
                <p class="text-white">{{ tx.type === 'send' ? 'Sent' : 'Received' }}</p>
                <p class="text-gray-400 text-sm">{{ tx.date }}</p>
              </div>
              <div class="text-right">
                <p :class="tx.type === 'send' ? 'text-red-400' : 'text-green-400'">
                  {{ tx.type === 'send' ? '-' : '+' }}{{ tx.amount }} QRL
                </p>
                <p class="text-gray-400 text-sm truncate max-w-[200px]">{{ tx.address }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Quick Actions -->
      <div>
        <h2 class="text-lg font-semibold text-white mb-4">Quick Actions</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button 
            @click="navigateToNewWallet" 
            class="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded flex items-center justify-center"
          >
            <span>Create Wallet</span>
          </button>
          <button 
            @click="navigateToSend" 
            class="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded flex items-center justify-center"
          >
            <span>Send QRL</span>
          </button>
          <button 
            @click="navigateToHistory" 
            class="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 px-4 rounded flex items-center justify-center"
          >
            <span>View History</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

interface Wallet {
  id: string
  name: string
  address: string
  balance: string
}

interface Transaction {
  id: string
  type: 'send' | 'receive'
  amount: string
  address: string
  date: string
}

const router = useRouter()
const wallets = ref<Wallet[]>([])
const recentTransactions = ref<Transaction[]>([])

onMounted(() => {
  // In a real application, you would fetch this data from your wallet management system
  // For now, we'll just use placeholder data
  wallets.value = [
    {
      id: 'wallet-1',
      name: 'My Wallet',
      address: 'Q0105001234567890abcdef',
      balance: '100.50'
    },
    {
      id: 'wallet-2',
      name: 'Savings',
      address: 'Q010500abcdef1234567890',
      balance: '250.75'
    }
  ]
  
  recentTransactions.value = [
    {
      id: 'tx-1',
      type: 'receive',
      amount: '10.00',
      address: 'Q010500abcdef1234567890',
      date: '2023-06-15 14:30'
    },
    {
      id: 'tx-2',
      type: 'send',
      amount: '5.00',
      address: 'Q0105001234567890abcdef',
      date: '2023-06-14 09:15'
    }
  ]
})

const navigateToNewWallet = () => {
  router.push('/new-wallet')
}

const navigateToWalletDetail = (walletId: string) => {
  router.push(`/wallet/${walletId}`)
}

const navigateToSend = () => {
  router.push('/send')
}

const navigateToHistory = () => {
  router.push('/history')
}
</script> 