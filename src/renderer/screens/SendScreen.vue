<template>
  <div class="max-w-xl mx-auto">
    <h1 class="text-2xl font-semibold tracking-tight text-text-primary mb-8">Send QRL</h1>

    <form class="space-y-6" @submit.prevent="handleSend">
      <div>
        <label for="wallet" class="block text-sm font-medium text-text-secondary mb-2">From wallet</label>
        <div class="inline-grid grid-cols-[1fr_--spacing(8)] w-full">
          <select
            id="wallet"
            name="wallet"
            v-model="selectedWalletId"
            class="col-span-full row-start-1 appearance-none pr-8 bg-input-bg text-input-text rounded-button px-4 py-2.5 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border tabular-nums"
          >
            <option value="" disabled>Select a wallet</option>
            <option v-for="wallet in walletStore.wallets" :key="wallet.id" :value="wallet.id">
              {{ wallet.name }} ({{ shortenAddress(wallet.address) }}) — {{ wallet.balance }} QRL
            </option>
          </select>
          <svg viewBox="0 0 8 5" width="8" height="5" fill="none" class="pointer-events-none col-start-2 row-start-1 place-self-center text-text-secondary">
            <path d="M.5.5 4 4 7.5.5" stroke="currentColor" />
          </svg>
        </div>
        <div v-if="selectedWallet" class="mt-2 flex items-center justify-between text-xs">
          <span class="text-text-secondary">
            Available
            <span class="text-text-primary font-medium tabular-nums">{{ selectedWallet.balance }} QRL</span>
          </span>
          <button
            type="button"
            :disabled="!selectedWallet"
            @click="showUnlock = true"
            class="flex items-center gap-1.5 text-text-secondary hover:text-text-primary disabled:opacity-50 transition-colors"
          >
            <CheckCircle2 v-if="unlockedHexSeed" class="w-3.5 h-3.5 text-[var(--color-brand-success)]" />
            <Unlock v-else class="w-3.5 h-3.5" />
            <span :class="unlockedHexSeed ? 'text-[var(--color-brand-success)]' : ''">{{ unlockedHexSeed ? 'Unlocked' : 'Unlock to sign' }}</span>
          </button>
        </div>
      </div>

      <div>
        <label for="amount" class="block text-sm font-medium text-text-secondary mb-2">Amount</label>
        <div class="relative">
          <input
            id="amount"
            name="amount"
            v-model="amount"
            type="number"
            min="0"
            step="0.000000001"
            placeholder="0.00"
            class="w-full bg-input-bg text-input-text rounded-button px-4 py-2.5 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <div class="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary text-sm font-medium">QRL</div>
        </div>
      </div>

      <div>
        <label for="address" class="block text-sm font-medium text-text-secondary mb-2">Recipient address</label>
        <input
          id="address"
          name="address"
          v-model="recipient"
          type="text"
          placeholder="Q0123…"
          class="w-full bg-input-bg text-input-text rounded-button px-4 py-2.5 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border font-mono text-sm"
        />
      </div>

      <div class="space-y-2">
        <button
          type="submit"
          :disabled="!canSend || isSending"
          class="w-full bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2.5 flex items-center justify-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--button-hover-bg)] transition-colors"
        >
          <Loader v-if="isSending" class="w-4 h-4 animate-spin" />
          <SendIcon v-else class="w-4 h-4" />
          {{ isSending ? 'Sending…' : 'Sign & Send' }}
        </button>
        <p v-if="!canSend && !isSending" class="text-center text-xs text-text-secondary">
          {{ missingReason }}
        </p>
      </div>

      <div v-if="lastTxHash" class="rounded-card border border-[var(--color-brand-success)]/30 bg-[var(--color-brand-success-soft)] p-3 text-sm text-[var(--color-brand-success-hover)] break-all">
        Sent. Tx hash: <code class="font-mono">{{ lastTxHash }}</code>
      </div>

      <div v-if="error" class="rounded-card border border-[var(--color-brand-danger)]/30 bg-[var(--color-brand-danger-soft)] p-3 text-sm text-[var(--color-brand-danger-hover)]">
        {{ error }}
      </div>
    </form>

    <UnlockWalletModal
      v-model="showUnlock"
      :expected-address="selectedWallet?.address || ''"
      @unlocked="onUnlocked"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Send as SendIcon, Loader, Unlock, CheckCircle2 } from 'lucide-vue-next'
import { useWalletStore } from '@/stores/wallet'
import { useNetworkStore } from '@/stores/network'
import { useToastStore } from '@/stores/toast'
import { shortenAddress } from '@/helpers/address'
import { signTransaction, TransactionFactory } from '@theqrl/web3-qrl-accounts'
import {
  estimateGas,
  getBaseFee,
  getChainId,
  getMaxPriorityFee,
  getTransactionCount,
  qrlToShor,
  sendRawTransaction,
  toQAddress,
} from '@/helpers/rpc'
import UnlockWalletModal from '@/components/UnlockWalletModal.vue'

const walletStore = useWalletStore()
const networkStore = useNetworkStore()
const toastStore = useToastStore()

const selectedWalletId = ref('')
const amount = ref('')
const recipient = ref('')
const isSending = ref(false)
const error = ref('')
const lastTxHash = ref('')
const showUnlock = ref(false)
const unlockedHexSeed = ref('')

const selectedWallet = computed(() =>
  walletStore.wallets.find(w => w.id === selectedWalletId.value)
)

const canSend = computed(() => {
  return Boolean(
    unlockedHexSeed.value &&
      selectedWallet.value &&
      recipient.value.trim() &&
      Number(amount.value) > 0
  )
})

const missingReason = computed(() => {
  if (!selectedWallet.value) return 'Pick a wallet to send from.'
  if (!unlockedHexSeed.value) return 'Unlock the wallet to sign.'
  if (!recipient.value.trim()) return 'Enter a recipient address.'
  if (!(Number(amount.value) > 0)) return 'Enter an amount greater than zero.'
  return ''
})

const clearSecret = () => {
  unlockedHexSeed.value = ''
}

onMounted(() => {
  walletStore.loadWallets()
  if (!selectedWalletId.value && walletStore.wallets.length > 0) {
    selectedWalletId.value = walletStore.wallets[0].id
  }
})

onUnmounted(clearSecret)

const onUnlocked = (payload: { address: string; hexSeed: string }) => {
  unlockedHexSeed.value = payload.hexSeed
  toastStore.showToast('Wallet unlocked for one transaction', 'success')
}

const handleSend = async () => {
  if (!canSend.value || !selectedWallet.value) return
  error.value = ''
  lastTxHash.value = ''
  isSending.value = true

  const hexSeed = unlockedHexSeed.value
  try {
    const api = networkStore.getApiUrl()
    const from = toQAddress(selectedWallet.value.address)
    const to = toQAddress(recipient.value.trim())
    const valueShor = qrlToShor(amount.value)
    const valueHex = `0x${valueShor.toString(16)}`

    const [nonce, chainId, baseFee, tip] = await Promise.all([
      getTransactionCount(api, from),
      getChainId(api),
      getBaseFee(api),
      getMaxPriorityFee(api),
    ])

    const gas = await estimateGas(api, { from, to, value: valueHex })

    const maxFeePerGas = baseFee * 2n + tip

    const txData: Record<string, unknown> = {
      type: '0x2',
      chainId: `0x${chainId.toString(16)}`,
      nonce: `0x${nonce.toString(16)}`,
      to,
      value: valueHex,
      gasLimit: `0x${gas.toString(16)}`,
      maxPriorityFeePerGas: `0x${tip.toString(16)}`,
      maxFeePerGas: `0x${maxFeePerGas.toString(16)}`,
    }

    const transaction = TransactionFactory.fromTxData(txData)
    const signed = await signTransaction(transaction, hexSeed)

    const txHash = await sendRawTransaction(api, signed.rawTransaction)

    lastTxHash.value = txHash
    toastStore.showToast('Transaction sent', 'success')
    amount.value = ''
    recipient.value = ''
  } catch (err) {
    console.error('Send failed:', err)
    error.value = err instanceof Error ? err.message : 'Send failed'
    toastStore.showToast('Send failed', 'error')
  } finally {
    clearSecret()
    isSending.value = false
  }
}
</script>
