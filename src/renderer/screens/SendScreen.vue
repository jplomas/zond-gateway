<template>
  <div class="max-w-xl mx-auto">
    <div class="bg-card-bg rounded-xl p-6 border border-border-color">
      <h2 class="text-xl font-semibold text-text-primary mb-6">Send QRL</h2>

      <form class="space-y-6" @submit.prevent="handleSend">
        <div>
          <label for="wallet" class="block text-sm font-medium text-text-secondary mb-2">From wallet</label>
          <div class="relative inline-grid grid-cols-[1fr_--spacing(8)] w-full">
            <select
              id="wallet"
              name="wallet"
              v-model="selectedWalletId"
              class="col-span-full row-start-1 appearance-none pr-8 bg-input-bg text-input-text rounded-lg px-4 py-3 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border"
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
              class="w-full bg-input-bg text-input-text rounded-lg px-4 py-3 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <div class="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary">QRL</div>
          </div>
          <div v-if="selectedWallet" class="mt-1 text-sm text-text-secondary">
            Available: {{ selectedWallet.balance }} QRL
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
            class="w-full bg-input-bg text-input-text rounded-lg px-4 py-3 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border font-mono text-sm"
          />
        </div>

        <div class="rounded-lg border border-border-color bg-bg-secondary p-3 flex items-center justify-between gap-3">
          <div class="text-sm">
            <div v-if="unlockedHexSeed" class="flex items-center gap-2 text-green-600 dark:text-green-400">
              <CheckCircle2 class="w-4 h-4" />
              Wallet unlocked — secret held in memory only
            </div>
            <div v-else class="text-text-secondary">
              Unlock the sending wallet to sign this transaction.
            </div>
          </div>
          <button
            type="button"
            :disabled="!selectedWallet"
            @click="showUnlock = true"
            class="text-sm bg-bg-primary hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-lg px-3 py-2 border border-border-color disabled:opacity-50 flex items-center gap-2"
          >
            <Unlock class="w-4 h-4" />
            {{ unlockedHexSeed ? 'Re-unlock' : 'Unlock' }}
          </button>
        </div>

        <button
          type="submit"
          :disabled="!canSend || isSending"
          class="w-full bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg px-4 py-3 flex items-center justify-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--button-hover-bg)] transition-colors"
        >
          <Loader v-if="isSending" class="w-5 h-5 animate-spin" />
          <SendIcon v-else class="w-5 h-5" />
          {{ isSending ? 'Sending…' : 'Sign & Send' }}
        </button>

        <div v-if="lastTxHash" class="rounded-lg border border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20 p-3 text-sm text-green-700 dark:text-green-300 break-all">
          Sent. Tx hash: <code class="font-mono">{{ lastTxHash }}</code>
        </div>

        <div v-if="error" class="rounded-lg border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-700 dark:text-red-300">
          {{ error }}
        </div>
      </form>
    </div>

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

const toShor = (qrl: string): bigint => {
  const [whole, frac = ''] = qrl.split('.')
  const padded = (frac + '000000000').slice(0, 9)
  return BigInt(whole || '0') * 1_000_000_000n + BigInt(padded || '0')
}

const handleSend = async () => {
  if (!canSend.value || !selectedWallet.value) return
  error.value = ''
  lastTxHash.value = ''
  isSending.value = true

  const hexSeed = unlockedHexSeed.value
  try {
    const api = networkStore.getApiUrl()
    const from = selectedWallet.value.address
    const to = recipient.value.trim()
    const valueShor = toShor(amount.value)

    const [nonceJson, chainJson, baseFeeJson] = await Promise.all([
      fetch(`${api}/nonce?address=${from}`).then(r => {
        if (!r.ok) throw new Error('Failed to fetch nonce')
        return r.json()
      }),
      fetch(`${api}/chainID`).then(r => {
        if (!r.ok) throw new Error('Failed to fetch chain id')
        return r.json()
      }),
      fetch(`${api}/pendingBaseFee`).then(r => {
        if (!r.ok) throw new Error('Failed to fetch base fee')
        return r.json()
      }),
    ])

    const txData: Record<string, unknown> = {
      from,
      to,
      gasLimit: 21000,
      type: '0x2',
      value: `0x${valueShor.toString(16)}`,
      chainId: chainJson.result,
      nonce: nonceJson.nonce,
    }

    const estimateRes = await fetch(`${api}/estimateGas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(txData),
    })
    if (!estimateRes.ok) throw new Error('Failed to estimate gas')
    const { result: gasEstimate } = await estimateRes.json()
    txData.gas = gasEstimate

    const tip = 0x174876eabcn
    const baseFeeBig = BigInt(baseFeeJson.result)
    txData.maxPriorityFeePerGas = `0x${tip.toString(16)}`
    txData.maxFeePerGas = `0x${(tip + baseFeeBig - 1n).toString(16)}`

    const transaction = TransactionFactory.fromTxData(txData)
    const signed = await signTransaction(transaction, hexSeed)

    const broadcastRes = await fetch(`${api}/rawTransaction`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: signed.rawTransaction }),
    })
    if (!broadcastRes.ok) throw new Error('Broadcast failed')
    const { result: txHash } = await broadcastRes.json()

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
