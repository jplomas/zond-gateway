<template>
  <div class="max-w-4xl mx-auto">
    <div class="flex items-center justify-between gap-4 mb-8">
      <h1 class="text-2xl font-semibold tracking-tight text-text-primary">Transaction History</h1>
      <button
        v-if="hasPending"
        type="button"
        @click="refreshPending"
        :disabled="isRefreshing"
        class="flex items-center gap-1.5 text-text-secondary hover:text-text-primary text-xs font-medium disabled:opacity-50 transition-colors"
        title="Re-check pending transactions"
      >
        <RefreshCw :class="['w-3.5 h-3.5', isRefreshing ? 'animate-spin' : '']" />
        Re-check
      </button>
    </div>

    <div v-if="transactions.length === 0" class="rounded-card p-10 text-center border border-border-color">
      <p class="text-text-secondary text-sm">No transactions yet.</p>
    </div>

    <div v-else class="rounded-card border border-border-color overflow-hidden">
      <table class="w-full text-sm">
        <thead>
          <tr class="text-text-secondary text-xs font-medium uppercase tracking-wide">
            <th class="text-left py-3 px-4 font-medium">Type</th>
            <th class="text-left py-3 px-4 font-medium">Date</th>
            <th class="text-left py-3 px-4 font-medium">Counterparty</th>
            <th class="text-right py-3 px-4 font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="tx in transactions"
            :key="tx.hash"
            class="border-t border-border-color/70 hover:bg-[var(--nav-hover-bg)] transition-colors cursor-pointer"
            @click="openDetails(tx)"
          >
            <td class="py-3 px-4">
              <span class="inline-flex items-center gap-2">
                <span
                  class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)]"
                >
                  <ArrowUpRight class="w-3.5 h-3.5" />
                </span>
                <span class="text-text-primary font-medium">Send</span>
                <span
                  v-if="tx.status === 'pending'"
                  class="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-[var(--color-brand-warning-hover)]"
                >
                  <Loader class="w-3 h-3 animate-spin" />
                  Pending
                </span>
                <span
                  v-else-if="tx.status === 'failed'"
                  class="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-[var(--color-brand-danger)]"
                >
                  Failed
                </span>
              </span>
            </td>
            <td class="py-3 px-4 text-text-secondary tabular-nums whitespace-nowrap">
              {{ formatDate(tx.timestamp) }}
            </td>
            <td class="py-3 px-4 text-text-secondary font-mono text-xs tracking-tight">
              <div class="flex items-center gap-1.5 group">
                <span class="truncate max-w-[24ch]">{{ shortenAddress(transactionRecipient(tx), 16) }}</span>
                <button
                  type="button"
                  @click.stop="copyToClipboard(transactionRecipient(tx), 'address')"
                  class="opacity-0 group-hover:opacity-100 focus:opacity-100 text-text-secondary hover:text-text-primary transition-colors"
                  aria-label="Copy recipient address"
                >
                  <Copy class="w-3 h-3" />
                </button>
              </div>
              <div class="text-[10px] opacity-70 mt-0.5 flex items-center gap-1 group/hash">
                <span class="truncate max-w-[24ch]">{{ shortenAddress(tx.hash, 12) }}</span>
                <button
                  type="button"
                  @click.stop="copyToClipboard(tx.hash, 'tx hash')"
                  class="opacity-0 group-hover/hash:opacity-100 focus:opacity-100 text-text-secondary hover:text-text-primary transition-colors"
                  aria-label="Copy transaction hash"
                >
                  <Copy class="w-3 h-3" />
                </button>
              </div>
            </td>
            <td class="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap text-text-primary">
              −{{ tx.amount }}
              <span class="text-text-secondary text-xs font-medium">QRL</span>
              <div v-if="tx.asset" class="text-xs whitespace-normal break-all">{{ tx.asset.description }}</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <TransactionDetailsModal v-model="showDetails" :tx="selectedTx" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ArrowUpRight, Copy, Loader, RefreshCw } from '@lucide/vue'
import { useTransactionsStore, type TxRecord } from '@/stores/transactions'
import { useToastStore } from '@/stores/toast'
import { transactionRecipient } from '@/helpers/transactionActivity'
import { shortenAddress } from '@/helpers/address'
import TransactionDetailsModal from '@/components/TransactionDetailsModal.vue'

const txStore = useTransactionsStore()
const toastStore = useToastStore()

const transactions = computed(() => txStore.transactions)
const hasPending = computed(() => transactions.value.some(t => t.status === 'pending'))
const isRefreshing = ref(false)
const showDetails = ref(false)
const selectedTx = ref<TxRecord | null>(null)

const openDetails = (tx: TxRecord) => {
  selectedTx.value = tx
  showDetails.value = true
}

const refreshPending = async () => {
  if (isRefreshing.value) return
  isRefreshing.value = true
  try {
    await txStore.refreshAll()
  } finally {
    isRefreshing.value = false
  }
}

const formatDate = (ts: number) => {
  const d = new Date(ts)
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

onMounted(() => {
  if (hasPending.value) txStore.refreshAll()
})

const copyToClipboard = async (text: string, label: string) => {
  try {
    await navigator.clipboard.writeText(text)
    toastStore.showToast(`${label} copied`, 'success')
  } catch (err) {
    console.error('Copy failed:', err)
    toastStore.showToast(`Failed to copy ${label}`, 'error')
  }
}
</script>
