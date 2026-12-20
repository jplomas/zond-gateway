<template>
  <div
    v-if="modelValue && tx"
    class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto"
    @click.self="close"
  >
    <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-lg w-full shadow-card">
      <div class="flex justify-between items-center mb-5">
        <h2 class="text-xl font-semibold text-text-primary">Transaction Details</h2>
        <button
          type="button"
          @click="close"
          class="p-2 text-text-secondary hover:text-text-primary transition-colors"
          aria-label="Close"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <p v-if="tx.asset" class="text-xs break-all mb-3">Asset recipient · {{ toChecksumQAddress(tx.asset.destination) }}</p>
      <div class="rounded-card border border-border-color overflow-hidden">
        <div class="px-5 py-4 border-b border-border-color/70 flex items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <span
              :class="[
                'inline-flex items-center justify-center w-9 h-9 rounded-full',
                isReceive
                  ? 'bg-[var(--color-brand-success-soft)] text-[var(--color-brand-success)]'
                  : 'bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)]',
              ]"
            >
              <component :is="isReceive ? ArrowDownLeft : ArrowUpRight" class="w-4 h-4" />
            </span>
            <div>
              <div class="text-sm font-medium text-text-primary capitalize">{{ isReceive ? 'Receive' : 'Send' }}</div>
              <div class="text-xs text-text-secondary tabular-nums">{{ formatDate(tx.timestamp) }}</div>
            </div>
          </div>
          <div class="text-right">
            <div
              class="font-semibold tabular-nums"
              :class="isReceive ? 'text-[var(--color-brand-success)]' : 'text-text-primary'"
            >
              {{ isReceive ? '+' : '−' }}{{ tx.amount }}
              <span class="text-text-secondary text-xs font-medium">QRL</span>
              <div v-if="tx.asset" class="text-xs whitespace-normal break-all">{{ tx.asset.description }}</div>
            </div>
            <div class="mt-1">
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
              <span
                v-else
                class="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-[var(--color-brand-success)]"
              >
                <CheckCircle2 class="w-3 h-3" />
                Confirmed
              </span>
            </div>
          </div>
        </div>

        <div class="px-5 py-3 border-b border-border-color/70">
          <div class="text-text-secondary text-xs font-medium uppercase tracking-wide mb-1.5">From</div>
          <div class="flex items-center gap-2 group">
            <code class="font-mono text-xs text-text-primary break-all flex-1">{{ toChecksumQAddress(tx.from) }}</code>
            <button
              type="button"
              @click="copy(toChecksumQAddress(tx.from), 'address')"
              class="opacity-0 group-hover:opacity-100 focus:opacity-100 text-text-secondary hover:text-text-primary transition-colors shrink-0"
              aria-label="Copy from address"
            >
              <Copy class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div class="px-5 py-3 border-b border-border-color/70">
          <div class="text-text-secondary text-xs font-medium uppercase tracking-wide mb-1.5">To</div>
          <div class="flex items-center gap-2 group">
            <code class="font-mono text-xs text-text-primary break-all flex-1">{{ toChecksumQAddress(tx.to) }}</code>
            <button
              type="button"
              @click="copy(toChecksumQAddress(tx.to), 'address')"
              class="opacity-0 group-hover:opacity-100 focus:opacity-100 text-text-secondary hover:text-text-primary transition-colors shrink-0"
              aria-label="Copy to address"
            >
              <Copy class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div class="px-5 py-3 border-b border-border-color/70">
          <div class="text-text-secondary text-xs font-medium uppercase tracking-wide mb-1.5">Transaction hash</div>
          <div class="flex items-center gap-2 group">
            <code class="font-mono text-xs text-text-primary break-all flex-1">{{ tx.hash }}</code>
            <button
              type="button"
              @click="copy(tx.hash, 'tx hash')"
              class="opacity-0 group-hover:opacity-100 focus:opacity-100 text-text-secondary hover:text-text-primary transition-colors shrink-0"
              aria-label="Copy transaction hash"
            >
              <Copy class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div class="px-5 py-3 flex items-center justify-between gap-4 text-sm">
          <div class="text-text-secondary text-xs font-medium uppercase tracking-wide">Block</div>
          <div class="font-mono text-xs text-text-primary tabular-nums">
            {{ blockLabel }}
          </div>
        </div>

        <div v-if="tx.chainId !== undefined" class="px-5 py-3 border-t border-border-color/70 flex items-center justify-between gap-4 text-sm">
          <div class="text-text-secondary text-xs font-medium uppercase tracking-wide">Chain ID</div>
          <div class="font-mono text-xs text-text-primary tabular-nums">{{ tx.chainId }}</div>
        </div>
      </div>

      <div class="mt-5 flex justify-end">
        <button
          type="button"
          @click="close"
          class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-button px-4 py-2 text-sm font-medium border border-border-color transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { X, Copy, ArrowDownLeft, ArrowUpRight, CheckCircle2, Loader } from '@lucide/vue'
import { useToastStore } from '@/stores/toast'
import { walletActivity } from '@/helpers/transactionActivity'
import { toChecksumQAddress } from '@/helpers/address'
import type { TxRecord } from '@/stores/transactions'

const props = defineProps<{
  modelValue: boolean
  tx: TxRecord | null
  perspectiveAddress?: string | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const toastStore = useToastStore()

const isReceive = computed(() => {
  if (!props.tx) return false
  if (!props.perspectiveAddress) return false
  return walletActivity(props.tx, props.perspectiveAddress)?.direction === 'receive'
})

const blockLabel = computed(() => {
  if (!props.tx) return ''
  if (props.tx.status === 'pending') return 'Pending'
  if (!props.tx.blockNumber) return '—'
  // Show as decimal for readability.
  try {
    return BigInt(props.tx.blockNumber).toString(10)
  } catch {
    return props.tx.blockNumber
  }
})

const close = () => emit('update:modelValue', false)

const copy = async (text: string, label: string) => {
  try {
    await navigator.clipboard.writeText(text)
    toastStore.showToast(`${label} copied`, 'success')
  } catch (err) {
    console.error('Copy failed:', err)
    toastStore.showToast(`Failed to copy ${label}`, 'error')
  }
}

const formatDate = (ts: number) => {
  const d = new Date(ts)
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
</script>
