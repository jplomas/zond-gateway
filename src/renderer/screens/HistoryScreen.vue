<template>
  <div class="max-w-4xl mx-auto">
    <h1 class="text-2xl font-semibold tracking-tight text-text-primary mb-8">Transaction History</h1>

    <div v-if="transactions.length === 0" class="rounded-card p-10 text-center border border-border-color">
      <p class="text-text-secondary text-sm">No transactions yet.</p>
    </div>

    <div v-else class="rounded-card border border-border-color overflow-hidden">
      <table class="w-full text-sm">
        <thead>
          <tr class="text-text-secondary text-xs font-medium uppercase tracking-wide">
            <th class="text-left py-3 px-4 font-medium">Type</th>
            <th class="text-left py-3 px-4 font-medium">Date</th>
            <th class="text-left py-3 px-4 font-medium">Hash</th>
            <th class="text-right py-3 px-4 font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="tx in transactions"
            :key="tx.hash"
            class="border-t border-border-color/70 hover:bg-[var(--nav-hover-bg)] transition-colors"
          >
            <td class="py-3 px-4">
              <span class="inline-flex items-center gap-2">
                <span
                  :class="[
                    'inline-flex items-center justify-center w-6 h-6 rounded-full',
                    tx.type === 'receive'
                      ? 'bg-[var(--color-brand-success-soft)] text-[var(--color-brand-success)]'
                      : 'bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)]',
                  ]"
                >
                  <component :is="tx.type === 'receive' ? ArrowDownLeft : ArrowUpRight" class="w-3.5 h-3.5" />
                </span>
                <span class="text-text-primary font-medium capitalize">{{ tx.type }}</span>
              </span>
            </td>
            <td class="py-3 px-4 text-text-secondary tabular-nums whitespace-nowrap">
              {{ tx.timestamp }}
            </td>
            <td class="py-3 px-4 text-text-secondary font-mono text-xs tracking-tight truncate max-w-[28ch]">
              {{ tx.hash }}
            </td>
            <td
              class="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap"
              :class="tx.type === 'receive' ? 'text-[var(--color-brand-success)]' : 'text-text-primary'"
            >
              {{ tx.type === 'receive' ? '+' : '−' }}{{ tx.amount }}
              <span class="text-text-secondary text-xs font-medium">QRL</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ArrowDownLeft, ArrowUpRight } from 'lucide-vue-next'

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
    timestamp: '2024-02-20 14:30:00',
  },
  {
    hash: '0x8765...4321',
    type: 'receive',
    amount: '5.0',
    status: 'completed',
    timestamp: '2024-02-20 13:15:00',
  },
])
</script>
