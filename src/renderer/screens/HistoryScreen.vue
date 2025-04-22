<template>
  <div class="max-w-4xl mx-auto">
    <div class="bg-card-bg rounded-xl p-6 border border-border-color">
      <h2 class="text-xl font-semibold text-text-primary mb-6">Transaction History</h2>
      
      <div class="space-y-4">
        <!-- Transaction Item -->
        <div v-for="tx in transactions" :key="tx.hash" class="bg-bg-secondary rounded-lg p-4 border border-border-color hover:bg-hover-bg transition-colors">
          <div class="flex items-center justify-between mb-2">
            <div class="flex items-center gap-2">
              <div :class="[
                'w-2 h-2 rounded-full',
                tx.status === 'completed' ? 'bg-[var(--success-color)]' : 'bg-[var(--error-color)]'
              ]"></div>
              <div class="flex items-center gap-2">
                <component :is="tx.type === 'receive' ? ArrowDownLeft : ArrowUpRight" class="w-5 h-5 text-[var(--qrl-yellow)]" />
                <span class="text-text-primary font-medium">{{ tx.type }}</span>
              </div>
            </div>
            <span class="text-text-primary font-medium">{{ tx.amount }} QRL</span>
          </div>
          
          <div class="text-sm text-text-secondary mb-2">
            {{ tx.timestamp }}
          </div>
          
          <div class="text-sm text-text-secondary font-mono break-all">
            {{ tx.hash }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight, ArrowDownLeft } from 'lucide-vue-next'

interface Transaction {
  hash: string
  type: 'send' | 'receive'
  amount: string
  status: 'completed' | 'failed'
  timestamp: string
}

const transactions = ref<Transaction[]>([
  {
    hash: '0x1234...5678',
    type: 'send',
    amount: '10.5',
    status: 'completed',
    timestamp: '2024-02-20 14:30:00'
  },
  {
    hash: '0x8765...4321',
    type: 'receive',
    amount: '5.0',
    status: 'completed',
    timestamp: '2024-02-20 13:15:00'
  }
])
</script> 