<template>
  <div class="max-w-xl mx-auto">
    <div
      v-if="lastTxHash"
      class="mb-6 rounded-card border p-4 text-sm"
      :class="lastTxHashConfirmed
        ? 'border-[var(--color-brand-success)]/30 bg-[var(--color-brand-success-soft)] text-[var(--color-brand-success-hover)]'
        : 'border-[var(--color-brand-warning)]/30 bg-[var(--color-brand-warning-soft)] text-[var(--color-brand-warning-hover)]'"
    >
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <span v-if="lastTxHashConfirmed" class="font-medium flex items-center gap-1.5">
          <CheckCircle2 class="w-4 h-4 text-[var(--color-brand-success)]" />
          Transaction sent
        </span>
        <span v-else class="font-medium flex items-center gap-1.5">
          <AlertTriangle class="w-4 h-4" />
          Broadcast, but the RPC endpoint reported a different hash
        </span>
        <div class="flex items-center gap-3">
          <button
            type="button"
            @click="copyToClipboard(lastTxHash, 'Tx hash')"
            class="flex items-center gap-1.5 hover:opacity-80 transition-opacity"
            aria-label="Copy transaction hash"
          >
            <Copy class="w-3.5 h-3.5" />
            Copy
          </button>
          <button
            type="button"
            @click="lastTxHash = ''"
            class="hover:opacity-80 transition-opacity"
            aria-label="Dismiss"
          >
            <X class="w-4 h-4" />
          </button>
        </div>
      </div>
      <p v-if="!lastTxHashConfirmed" class="mb-1.5 text-xs text-pretty">
        The hash below was computed on this computer from the signed transaction. Use it to check in History
        whether the transaction is confirmed; do not rely on the endpoint's reply.
      </p>
      <code class="font-mono text-xs break-all">{{ lastTxHash }}</code>
    </div>

    <h1 class="text-2xl font-semibold tracking-tight text-text-primary mb-8">Send &amp; contracts</h1>

    <form @submit.prevent="handleSend">
      <!-- The whole form is frozen while a draft is being prepared or sent, so
           what is reviewed cannot drift from what was entered. -->
      <fieldset :disabled="isPreparing || isSending || showConfirm || showAirgap" class="space-y-6 min-w-0">
      <label class="block text-sm text-text-secondary">Operation
        <select name="operation" v-model="operation" class="w-full bg-input-bg border border-input-border rounded-button p-3">
          <option value="transfer">Transfer QRL</option><option value="asset">Tokens &amp; NFTs</option><option value="call">Call a contract</option><option value="deploy">Deploy a contract</option>
        </select>
      </label>
      <label v-if="operation === 'call' || operation === 'deploy'" class="block text-sm text-text-secondary">{{operation === 'deploy' ? 'Initialization bytecode' : 'Call data'}}
        <textarea name="call-data" v-model="callData" rows="4" spellcheck="false" class="w-full bg-input-bg border border-input-border rounded-button p-3 font-mono" placeholder="0x…"></textarea>
        <span>Review the complete data on Latch. Contract actions may transfer assets beyond the native QRL amount.</span>
      </label>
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
              {{ wallet.name }} ({{ shortenAddress(wallet.address) }}) — {{ wallet.balance }} QRL{{ wallet.watchOnly ? ' · Watch' : '' }}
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
            <Smartphone v-else-if="airgapSelected" class="w-3.5 h-3.5 text-[var(--accent-color)]" />
            <Unlock v-else class="w-3.5 h-3.5" />
            <span :class="unlockedHexSeed ? 'text-[var(--color-brand-success)]' : airgapSelected ? 'text-[var(--accent-color)]' : ''">
              {{ unlockedHexSeed ? 'Unlocked' : airgapSelected ? 'Offline phone (Latch)' : 'Unlock to sign' }}
            </span>
          </button>
        </div>
      </div>

      <AssetPanel v-if="operation === 'asset' && selectedWallet && networkStore.configured"
        :key="JSON.stringify([selectedWallet.address, networkStore.chainId, networkStore.getApiUrl()])"
        :owner="selectedWallet.address" :chain="networkStore.chainId" :endpoint="networkStore.getApiUrl()"
        @change="assetTransfer = $event" />
      <template v-if="operation !== 'asset'">
      <div>
        <label for="amount" class="block text-sm font-medium text-text-secondary mb-2">Amount</label>
        <div class="relative">
          <input
            id="amount"
            name="amount"
            v-model="amount"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            placeholder="0.00"
            class="w-full bg-input-bg text-input-text rounded-button px-4 py-2.5 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <div class="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary text-sm font-medium">QRL</div>
        </div>
      </div>

      <div v-if="operation !== 'deploy'" ref="recipientWrap">
        <div class="flex items-center justify-between mb-2">
          <label for="address" class="block text-sm font-medium text-text-secondary">Recipient address</label>
          <button
            v-if="recipientChoices.length > 0"
            type="button"
            @click="showAddressBook = !showAddressBook"
            class="flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary transition-colors"
          >
            <BookUser class="w-3.5 h-3.5" />
            Address book
          </button>
        </div>
        <div class="relative">
          <input
            id="address"
            name="address"
            v-model="recipient"
            type="text"
            placeholder="Q + 128 hex characters"
            class="w-full bg-input-bg text-input-text rounded-button px-4 py-2.5 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border font-mono text-sm"
          />
          <div
            v-if="showAddressBook"
            class="absolute z-20 mt-1 w-full rounded-button border border-border-color bg-white dark:bg-card-bg shadow-card max-h-64 overflow-auto"
          >
            <button
              v-for="w in recipientChoices"
              :key="w.id"
              type="button"
              @click="pickRecipient(w.address)"
              class="w-full text-left px-3 py-2 hover:bg-[var(--nav-hover-bg)] transition-colors flex items-center gap-2.5"
            >
              <Identicon :hex="hexOf(w.address)" :size="24" />
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1 min-w-0">
                  <span class="text-sm text-text-primary truncate">{{ w.name || 'Unnamed' }}</span>
                  <WatchBadge v-if="isWatchOnly(w)" icon-only />
                </div>
                <div class="text-xs text-text-secondary font-mono truncate">{{ shortenAddress(w.address, 24) }}</div>
              </div>
              <span class="text-xs text-text-secondary tabular-nums shrink-0">{{ w.balance }} QRL</span>
            </button>
          </div>
        </div>
        <NameLookup v-if="selectedWallet && operation === 'transfer'" :owner="selectedWallet.address" @select="recipient = $event" />
      </div>

      <div v-if="operation === 'call'" class="space-y-2 text-sm">
        <button type="button" class="rounded-button border border-border-color px-4 py-2" @click="simulate">Read / simulate without signing</button>
        <pre v-if="simulation" class="whitespace-pre-wrap break-all max-h-48 overflow-auto">{{ simulation }}</pre>
      </div>
      </template>
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="block text-sm font-medium text-text-secondary">Network fee</label>
          <span v-if="feePreviewQrl" class="text-xs text-text-secondary">
            ≈ <span class="text-text-primary font-medium tabular-nums">{{ feePreviewQrl }} QRL</span>
          </span>
        </div>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="t in tiers"
            :key="t.value"
            type="button"
            @click="feeTier = t.value"
            class="rounded-button border px-3 py-2 text-center transition-colors"
            :class="[
              feeTier === t.value && !advancedActive
                ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/10 text-text-primary'
                : 'border-border-color text-text-secondary hover:text-text-primary hover:border-[var(--accent-color)]/50',
            ]"
          >
            <div class="text-sm font-medium">{{ t.label }}</div>
            <div class="text-[11px] text-text-secondary">{{ t.hint }}</div>
          </button>
        </div>

        <button
          type="button"
          @click="showAdvanced = !showAdvanced"
          class="mt-2 flex items-center gap-1 text-xs text-text-secondary hover:text-text-primary transition-colors"
        >
          <ChevronRight class="w-3.5 h-3.5 transition-transform" :class="showAdvanced ? 'rotate-90' : ''" />
          Advanced
          <span
            v-if="advancedActive"
            class="ml-1 rounded-full bg-[var(--accent-color)]/10 text-[var(--accent-color)] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide"
          >
            Custom
          </span>
        </button>

        <div v-if="showAdvanced" class="mt-2 space-y-3 rounded-button border border-border-color p-3">
          <p class="text-xs text-text-secondary text-pretty">
            Enter values in Shor (1 QRL = 1,000,000,000 Shor). Leave a field blank to use the
            <span class="capitalize">{{ feeTier }}</span> tier. The gas limit is estimated automatically.
          </p>
          <div>
            <label for="maxFee" class="block text-xs font-medium text-text-secondary mb-1">Max fee per gas (Shor)</label>
            <input
              id="maxFee"
              name="maxFee"
              v-model="customMaxFeeShor"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              maxlength="100"
              :placeholder="suggestedMaxFeeShor || 'auto'"
              class="w-full bg-input-bg text-input-text rounded-button px-3 py-2 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>
          <div>
            <label for="tip" class="block text-xs font-medium text-text-secondary mb-1">Priority fee / tip (Shor)</label>
            <input
              id="tip"
              name="tip"
              v-model="customTipShor"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              maxlength="100"
              :placeholder="suggestedTipShor || 'auto'"
              class="w-full bg-input-bg text-input-text rounded-button px-3 py-2 focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] border border-input-border tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>
          <p v-if="advancedWarning" class="text-xs text-[var(--color-brand-warning-hover)]">{{ advancedWarning }}</p>
        </div>
      </div>

      <div class="space-y-2">
        <button
          type="submit"
          :disabled="!canSend || isPreparing || isSending"
          class="w-full bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2.5 flex items-center justify-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--button-hover-bg)] transition-colors"
        >
          <Loader v-if="isPreparing" class="w-4 h-4 animate-spin" />
          <SendIcon v-else class="w-4 h-4" />
          {{ isPreparing ? 'Preparing…' : 'Review' }}
        </button>
        <p v-if="!canSend && !isPreparing && !isSending" class="text-center text-xs text-text-secondary">
          {{ missingReason }}
        </p>
      </div>

      <div v-if="error" class="rounded-card border border-[var(--color-brand-danger)]/30 bg-[var(--color-brand-danger-soft)] p-3 text-sm text-[var(--color-brand-danger-hover)]">
        {{ error }}
      </div>
      </fieldset>
    </form>

    <UnlockWalletModal
      v-model="showUnlock"
      :expected-address="selectedWallet?.address || ''"
      :preferred-signer="preferredSigner"
      @unlocked="onUnlocked"
      @airgap="onAirgapSelected"
    />

    <AirgapSignModal v-model="showAirgap" :draft="draft" @broadcast="onAirgapBroadcast" />

    <div
      v-if="showConfirm && draft"
      class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto"
    >
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-lg w-full shadow-card">
        <div class="flex justify-between items-center mb-5">
          <h2 class="text-xl font-semibold text-text-primary">Confirm Transaction</h2>
          <button
            type="button"
            @click="closeConfirm"
            class="p-2 text-text-secondary hover:text-text-primary transition-colors"
            aria-label="Close"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <div v-if="draft.txData.data && draft.txData.data !== '0x'" class="mb-4 p-3 border border-border-color rounded-button">
          <strong>{{ draft.to ? 'Contract call' : 'Contract deployment' }}</strong>
          <div v-if="draft.asset" class="break-all my-2">
            <strong>{{ draft.asset.description }}</strong>
            <div class="text-xs font-mono">Asset recipient · {{ draft.asset.destination }}</div>
          </div>
          <p class="text-sm">Native QRL amount does not describe token transfers or approvals. Review all data before signing.</p>
          <details><summary>Inspect full data</summary><pre class="whitespace-pre-wrap break-all max-h-48 overflow-auto text-xs">{{ draft.txData.data }}</pre></details>
        </div>
        <div class="rounded-card border border-border-color overflow-hidden mb-5">
          <div class="px-5 py-4 border-b border-border-color/70">
            <div class="text-text-secondary text-xs font-medium uppercase tracking-wide mb-2">Amount</div>
            <div class="text-3xl font-semibold tracking-tight text-text-primary tabular-nums">
              {{ draft.amountQrl }}
              <span class="text-text-secondary text-lg font-medium">QRL</span>
            </div>
          </div>

          <div class="px-5 py-3 border-b border-border-color/70">
            <div class="text-text-secondary text-xs font-medium uppercase tracking-wide mb-1.5">From</div>
            <div class="text-sm font-medium text-text-primary">{{ draft.fromName }}</div>
            <div class="font-mono text-xs text-text-secondary leading-relaxed break-all">{{ groupAddress(draft.fromChecksum).join(' ') }}</div>
          </div>

          <div class="px-5 py-3 border-b border-border-color/70">
            <div class="text-text-secondary text-xs font-medium uppercase tracking-wide mb-1.5">To</div>
            <div v-if="draft.toName" class="text-sm font-medium text-text-primary">{{ draft.toName }}</div>
            <div class="font-mono text-xs text-text-primary leading-relaxed break-all">{{ draft.to ? groupAddress(draft.toChecksum).join(' ') : 'New contract deployment' }}</div>
          </div>

          <div class="px-5 py-3 flex items-center justify-between border-b border-border-color/70">
            <div class="text-text-secondary text-xs font-medium uppercase tracking-wide">Network fee (max)</div>
            <div class="font-medium text-text-primary tabular-nums text-sm">
              {{ draft.maxFeeQrl }}
              <span class="text-text-secondary text-xs font-medium">QRL</span>
            </div>
          </div>

          <dl class="px-5 py-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-text-secondary">
            <dt>Chain ID</dt><dd class="text-right font-mono text-text-primary">{{ BigInt(draft.chainId) }} ({{ draft.chainId }})</dd>
            <dt>Nonce</dt><dd class="text-right font-mono text-text-primary">{{ draft.nonce }}</dd>
            <dt>Gas limit</dt><dd class="text-right font-mono text-text-primary">{{ draft.gas }}</dd>
            <dt>Max fee per gas</dt><dd class="text-right font-mono text-text-primary">{{ nshorToShor(draft.maxFeePerGas) }} Shor</dd>
            <dt>Priority fee per gas</dt><dd class="text-right font-mono text-text-primary">{{ nshorToShor(draft.tip) }} Shor</dd>
          </dl>
        </div>

        <p v-for="note in draft.notices" :key="note" class="mb-3 text-xs text-text-secondary text-pretty">{{ note }}</p>

        <div
          v-if="draft.warnings.length"
          class="rounded-button border border-[var(--color-brand-danger)]/40 bg-[var(--color-brand-danger-soft)] p-3 mb-3 text-xs text-[var(--color-brand-danger-hover)]"
        >
          <p v-for="warning in draft.warnings" :key="warning" class="flex items-start gap-2 mb-2 text-pretty">
            <AlertTriangle class="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            <span>{{ warning }}</span>
          </p>
          <label class="flex items-center gap-2 font-medium">
            <input v-model="warningsAcknowledged" name="acknowledge-warnings" type="checkbox" />
            I have checked this and want to continue
          </label>
        </div>

        <div class="rounded-button border border-[var(--color-brand-warning)]/30 bg-[var(--color-brand-warning-soft)] p-3 mb-5 text-xs text-[var(--color-brand-warning-hover)] flex items-start gap-2">
          <AlertTriangle class="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          <span class="text-pretty">
            Once broadcast, the transaction can't be reversed. Double-check the recipient address.
          </span>
        </div>

        <div class="flex justify-end gap-3">
          <button
            type="button"
            @click="closeConfirm"
            :disabled="isSending"
            class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-button px-4 py-2 text-sm font-medium border border-border-color transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="airgapSelected ? startAirgap() : executeSend()"
            :disabled="isSending || (draft.warnings.length > 0 && !warningsAcknowledged)"
            class="bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2 text-sm font-medium flex items-center gap-2 disabled:opacity-50"
          >
            <Loader v-if="isSending" class="w-4 h-4 animate-spin" />
            <Smartphone v-else-if="airgapSelected" class="w-4 h-4" />
            <SendIcon v-else class="w-4 h-4" />
            {{ isSending ? 'Broadcasting…' : airgapSelected ? 'Sign on phone' : 'Confirm & Sign' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Send as SendIcon, Loader, Unlock, CheckCircle2, X, AlertTriangle, Smartphone, Copy, ChevronRight, BookUser } from '@lucide/vue'
import { useWalletStore } from '@/stores/wallet'
import { useNetworkStore } from '@/stores/network'
import { useSettingsStore } from '@/stores/settings'
import { useToastStore } from '@/stores/toast'
import { useTransactionsStore } from '@/stores/transactions'
import { addressMatches, groupAddress, shortenAddress } from '@/helpers/address'
import { addressHexBody } from '@/helpers/identicon'
import { sortWallets, isWatchOnly } from '@/helpers/addressBook'
import { buildDraft, signDraft, type SendDraft } from '@/helpers/sendDraft'
import {
  callContract,
  estimateGas,
  getBalance,
  getBalanceShor,
  getBaseFee,
  getChainId,
  getMaxPriorityFee,
  getTransactionCount,
  formatShorAsQrl,
  nshorToShor,
  qrlToShor,
  shorToNshor,
  RpcError,
  sendRawTransaction,
  toQAddress,
} from '@/helpers/rpc'
import NameLookup from '@/components/NameLookup.vue'
import AssetPanel from '@/components/AssetPanel.vue'
import { decodeResult, type AssetTransfer } from '@/helpers/contracts'
import Identicon from '@/components/Identicon.vue'
import WatchBadge from '@/components/WatchBadge.vue'
import UnlockWalletModal from '@/components/UnlockWalletModal.vue'
import type { Signer } from '@/helpers/signers'
import AirgapSignModal from '@/components/AirgapSignModal.vue'

type FeeTier = 'normal' | 'fast' | 'fastest'
// A simple transfer costs 21000 gas; used only for the pre-review fee preview.
// The actual send uses the node's estimateGas.
const PREVIEW_GAS = 21_000n

const route = useRoute()
const walletStore = useWalletStore()
const networkStore = useNetworkStore()
const settingsStore = useSettingsStore()
const toastStore = useToastStore()
const txStore = useTransactionsStore()

const selectedWalletId = ref('')
const amount = ref('')
const recipient = ref('')
const operation = ref<'transfer'|'call'|'deploy'|'asset'>(route.query.assets === '1' ? 'asset' : 'transfer')
const assetTransfer = ref<AssetTransfer | null>(null)
const simulation = ref('')
const callData = ref('')
const isPreparing = ref(false)
const isSending = ref(false)
const error = ref('')
const lastTxHash = ref('')
// Whether the RPC endpoint returned the same hash as the one computed locally.
const lastTxHashConfirmed = ref(true)
const showUnlock = ref(false)
const unlockedHexSeed = ref('')
// The address the cached seed was verified against when it was unlocked.
const unlockedAddress = ref('')
const warningsAcknowledged = ref(false)
// Airgap (offline phone) signing: the desktop never holds a seed; the phone
// signs and we broadcast the signed raw tx returned over QR.
// Follows the selected wallet's signer (see preferredSigner): selected when
// that is the offline phone; otherwise the wallet is unlocked first.
const airgapSelected = ref(settingsStore.defaultSigner === 'airgap')
const showAirgap = ref(false)
const showConfirm = ref(false)
const draft = ref<SendDraft | null>(null)

// Fee selection: Normal/Fast/Fastest scale the node-suggested priority tip; the
// Advanced accordion overrides max fee and/or tip directly (entered in Shor).
const feeTier = ref<FeeTier>('normal')
const showAdvanced = ref(false)
const customMaxFeeShor = ref('')
const customTipShor = ref('')
const baseFeeLive = ref<bigint | null>(null)
const suggestedTipLive = ref<bigint | null>(null)

// Recipient address-book picker.
const showAddressBook = ref(false)
const recipientWrap = ref<HTMLElement | null>(null)

const selectedWallet = computed(() =>
  walletStore.wallets.find(w => w.id === selectedWalletId.value)
)

const hexOf = (address: string) => addressHexBody(address)

const tiers: { value: FeeTier; label: string; hint: string }[] = [
  { value: 'normal', label: 'Normal', hint: 'Standard tip' },
  { value: 'fast', label: 'Fast', hint: '~1.5× tip' },
  { value: 'fastest', label: 'Fastest', hint: '~2× tip' },
]

const hasCustomTip = computed(() => String(customTipShor.value).trim() !== '')
const hasCustomMaxFee = computed(() => String(customMaxFeeShor.value).trim() !== '')
const advancedActive = computed(() => hasCustomTip.value || hasCustomMaxFee.value)
const customFeeError = computed(() => {
  for (const value of [customTipShor.value, customMaxFeeShor.value]) {
    const text = String(value).trim()
    if (!text) continue
    if (text.length > 100 || !/^(?:[0-9]+(?:\.[0-9]{0,9})?|\.[0-9]{1,9})$/.test(text)) return 'Enter fees as plain decimal Shor values with up to 9 decimal places.'
    if (shorToNshor(text) > (1n << 256n) - 1n) return 'Fee exceeds the maximum transaction quantity.'
  }
  return ''
})

// The fee selection as entered. Taken once, before any network call, when a
// draft is prepared.
const feeInputs = () => ({
  tier: feeTier.value,
  tip: hasCustomTip.value ? String(customTipShor.value).trim() : null,
  maxFee: hasCustomMaxFee.value ? String(customMaxFeeShor.value).trim() : null,
})

// tip = node-suggested × tier multiplier (1, 3/2, 2), as integer bigint math.
const tierTip = (suggestedTip: bigint, tier: FeeTier = feeTier.value): bigint => {
  if (tier === 'fast') return (suggestedTip * 3n) / 2n
  if (tier === 'fastest') return suggestedTip * 2n
  return suggestedTip
}

// Effective tip + maxFeePerGas (nShor) for the given live network values,
// honouring any Advanced overrides.
const computeFees = (baseFee: bigint, suggestedTip: bigint, inputs = feeInputs()) => {
  const tip = inputs.tip !== null ? shorToNshor(inputs.tip) : tierTip(suggestedTip, inputs.tier)
  const maxFeePerGas = inputs.maxFee !== null ? shorToNshor(inputs.maxFee) : baseFee * 2n + tip
  return { tip, maxFeePerGas }
}

const suggestedTipShor = computed(() =>
  suggestedTipLive.value != null ? nshorToShor(tierTip(suggestedTipLive.value)) : ''
)
const suggestedMaxFeeShor = computed(() =>
  baseFeeLive.value != null && suggestedTipLive.value != null
    ? nshorToShor(baseFeeLive.value * 2n + tierTip(suggestedTipLive.value))
    : ''
)

// Approximate max fee for the current selection, shown before review.
const feePreviewQrl = computed(() => {
  if (operation.value !== 'transfer' || customFeeError.value || baseFeeLive.value == null || suggestedTipLive.value == null) return ''
  const { maxFeePerGas } = computeFees(baseFeeLive.value, suggestedTipLive.value)
  return formatShorAsQrl(maxFeePerGas * PREVIEW_GAS)
})

const advancedWarning = computed(() => {
  if (customFeeError.value) return customFeeError.value
  if (!hasCustomMaxFee.value || baseFeeLive.value == null) return ''
  if (shorToNshor(customMaxFeeShor.value) < baseFeeLive.value) {
    return 'Max fee is below the current base fee — the transaction may not be mined.'
  }
  return ''
})

// Address-book choices for the recipient picker: every saved address except the
// one selected as sender, in name order.
const recipientChoices = computed(() =>
  sortWallets(
    walletStore.wallets.filter(w => w.id !== selectedWalletId.value),
    'name-asc'
  )
)

const pickRecipient = (address: string) => {
  recipient.value = address
  showAddressBook.value = false
}

const onDocMouseDown = (e: MouseEvent) => {
  if (!showAddressBook.value) return
  if (recipientWrap.value && !recipientWrap.value.contains(e.target as Node)) {
    showAddressBook.value = false
  }
}

const fetchFeeData = async () => {
  try {
    const api = networkStore.getApiUrl()
    if (!api) { baseFeeLive.value = null; suggestedTipLive.value = null; return }
    const [bf, tip] = await Promise.all([getBaseFee(api), getMaxPriorityFee(api)])
    if (api !== networkStore.getApiUrl()) return
    baseFeeLive.value = bf
    suggestedTipLive.value = tip
  } catch (err) {
    console.error('Fee data fetch failed:', err)
    baseFeeLive.value = null
    suggestedTipLive.value = null
  }
}

// Each wallet remembers the signer it last used; until its first use the
// default signer from Settings applies.
const preferredSigner = computed<Signer>(() => selectedWallet.value?.lastSigner ?? settingsStore.defaultSigner)
const rememberSigner = (signer: Signer, wallet = selectedWallet.value) => {
  if (wallet && wallet.lastSigner !== signer) walletStore.updateWallet(wallet.id, { lastSigner: signer })
}

const signingReady = computed(() => Boolean(unlockedHexSeed.value) || airgapSelected.value)

watch(operation, () => {
  assetTransfer.value = null
  amount.value = recipient.value = callData.value = error.value = ''
})
watch([operation, selectedWalletId, recipient, amount, callData, () => networkStore.getApiUrl(), () => networkStore.chainId],
  () => { simulation.value = '' })

async function simulate() {
  const wallet = selectedWallet.value
  if (!wallet) return
  isPreparing.value = true
  error.value = simulation.value = ''
  try {
    const api = networkStore.getApiUrl()
    const chain = networkStore.chainId
    const to = toQAddress(recipient.value)
    const data = callData.value || '0x'
    const value = qrlToShor(amount.value || '0')
    if (await getChainId(api) !== chain) throw Error('RPC network mismatch.')
    const result = await callContract(api, wallet.address, to, data, value)
    if (api === networkStore.getApiUrl() && chain === networkStore.chainId && wallet.id === selectedWalletId.value)
      simulation.value = result
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Call failed.'
  } finally { isPreparing.value = false }
}

const canSend = computed(() => {
  if (!networkStore.configured || customFeeError.value || !signingReady.value || !selectedWallet.value) return false
  if (operation.value === 'asset') return !!assetTransfer.value
  if (operation.value !== 'deploy' && !recipient.value.trim()) return false
  if (!/^(0|[1-9][0-9]*)(\.[0-9]{1,18})?$/.test(amount.value)) return false
  return operation.value === 'transfer' ? qrlToShor(amount.value) > 0n : /^0x([0-9a-f]{2})+$/.test(callData.value)
})

const missingReason = computed(() => {
  if (customFeeError.value) return customFeeError.value
  if (!networkStore.configured) return 'Configure a Chain ID and RPC endpoint in Settings.'
  if (!selectedWallet.value) return 'Pick a wallet to send from.'
  if (!signingReady.value) return 'Choose how to sign (unlock or offline phone (Latch)).'
  if (operation.value === 'asset') return 'Select an asset, amount or verified NFT, and recipient.'
  if (operation.value !== 'deploy' && !recipient.value.trim()) return 'Enter a recipient address.'
  if (!/^(0|[1-9][0-9]*)(\.[0-9]{1,18})?$/.test(amount.value)) return 'Enter an exact QRL amount with up to 18 decimals.'
  if(operation.value !== 'transfer' && !/^0x([0-9a-f]{2})+$/.test(callData.value)) return 'Enter lowercase hexadecimal contract data.'
  return ''
})

const clearSecret = () => {
  unlockedHexSeed.value = ''
  unlockedAddress.value = ''
}

const discardDraft = () => {
  showConfirm.value = false
  showAirgap.value = false
  draft.value = null
  warningsAcknowledged.value = false
}

// A seed is unlocked for one wallet. Changing the sender discards it, and any
// draft built for the previous sender.
watch(selectedWalletId, () => {
  clearSecret()
  discardDraft()
  airgapSelected.value = preferredSigner.value === 'airgap'
})

onMounted(() => {
  walletStore.loadWallets()
  if (!selectedWalletId.value) {
    // Prefer the wallet the Send click came from (?walletId=…); fall back to
    // the first wallet when it's absent or no longer exists.
    const requestedId = route.query.walletId
    const requested =
      typeof requestedId === 'string'
        ? walletStore.wallets.find(w => w.id === requestedId)
        : undefined
    if (requested) {
      selectedWalletId.value = requested.id
    } else if (walletStore.wallets.length > 0) {
      selectedWalletId.value = walletStore.wallets[0].id
    }
  }
  fetchFeeData()
  document.addEventListener('mousedown', onDocMouseDown)
})

// Base fee / suggested tip are network-specific; refresh them on a switch.
watch(() => [networkStore.getApiUrl(), networkStore.chainId], () => {
  discardDraft()
  fetchFeeData()
})

onUnmounted(() => {
  clearSecret()
  document.removeEventListener('mousedown', onDocMouseDown)
})

const onUnlocked = (payload: { address: string; hexSeed: string; signer: Signer }) => {
  if (!selectedWallet.value || !addressMatches(selectedWallet.value.address, payload.address)) {
    clearSecret()
    toastStore.showToast('That secret does not belong to the selected wallet', 'error')
    return
  }
  unlockedHexSeed.value = payload.hexSeed
  unlockedAddress.value = payload.address
  airgapSelected.value = false
  rememberSigner(payload.signer)
  toastStore.showToast('Wallet unlocked for one transaction', 'success')
}

const onAirgapSelected = () => {
  // Desktop holds no secret on this path; the phone signs.
  clearSecret()
  airgapSelected.value = true
  rememberSigner('airgap')
  toastStore.showToast('Offline phone (Latch) signing selected', 'success')
}

// Review → confirm hands the unsigned draft to the airgap QR workflow instead
// of signing locally.
const startAirgap = () => {
  showConfirm.value = false
  showAirgap.value = true
}

const resetForm = () => {
  amount.value = ''
  recipient.value = ''
  operation.value = 'transfer'
  callData.value = ''
}

const recordSent = (d: SendDraft, hash: string) => {
  txStore.add({
    hash,
    from: d.from,
    to: d.to,
    amount: d.amountQrl,
    ...(d.asset ? { asset: d.asset } : {}),
    status: 'pending',
    timestamp: Date.now(),
    chainId: d.chainId,
  })
}

const afterBroadcast = (d: SendDraft, hash: string, hashConfirmed: boolean) => {
  lastTxHash.value = hash
  lastTxHashConfirmed.value = hashConfirmed
  toastStore.showToast(
    hashConfirmed ? 'Transaction sent' : 'Sent, but the RPC endpoint reported a different hash. The hash shown was computed locally.',
    hashConfirmed ? 'success' : 'error'
  )
  resetForm()
  discardDraft()
  // Refresh sender + (if known locally) recipient balances asynchronously.
  refreshBalance(d.from)
  if (d.to && walletStore.getByAddress(d.to)) refreshBalance(d.to)
}

// The air-gap modal has broadcast the signed reply. `txHash` is computed
// locally from the signed bytes.
const onAirgapBroadcast = (txHash: string, hashConfirmed: boolean) => {
  const d = draft.value
  if (!d) return
  // Already broadcast: a History record that cannot be saved must not hide that.
  try { recordSent(d, txHash) } catch (err) {
    console.error('Could not record the transaction:', err)
    toastStore.showToast('Sent, but it could not be saved to History. Copy the hash shown.', 'error')
  }
  // The wallet that owns the draft has now signed on the phone, even if the
  // signer was never chosen by hand (it was the default).
  rememberSigner('airgap', walletStore.getByAddress(d.from))
  airgapSelected.value = true
  afterBroadcast(d, txHash, hashConfirmed)
}

const handleSend = async () => {
  if (!canSend.value || !selectedWallet.value || isPreparing.value) return
  error.value = ''
  lastTxHash.value = ''
  isPreparing.value = true
  discardDraft()

  try {
    // Every input is read here, once, before the first network call. Nothing
    // below this block reads the form again.
    const api = networkStore.getApiUrl()
    const wallet = selectedWallet.value
    const asset = operation.value === 'asset' ? assetTransfer.value : null
    const op = operation.value === 'asset' ? 'call' : operation.value
    if (operation.value === 'asset' && !asset) throw Error('Refresh the selected asset.')
    const recipientText = op === 'deploy' ? '' : asset?.contract ?? recipient.value.trim()
    const from = toQAddress(wallet.address)
    const fromName = wallet.name || 'Unnamed Wallet'
    const to = recipientText ? toQAddress(recipientText) : ''
    const toUnchecksummed = !asset && !/[A-F]/.test(recipientText.replace(/^(q|0x)/i, ''))
    const data = op === 'transfer' ? '0x' : asset?.data ?? callData.value
    const valueShor = asset ? 0n : qrlToShor(amount.value)
    const fees = feeInputs()
    if (customFeeError.value) throw new Error(customFeeError.value)

    const [nonce, chainId, baseFee, suggestedTip, balance] = await Promise.all([
      getTransactionCount(api, from),
      getChainId(api),
      getBaseFee(api),
      getMaxPriorityFee(api),
      getBalanceShor(api, from),
    ])

    if (api !== networkStore.getApiUrl() || chainId !== networkStore.chainId) throw Error('RPC Chain ID does not match the configured network. Check Network Settings.')

    // Keep the live preview values current, then apply the tier / Advanced overrides.
    baseFeeLive.value = baseFee
    suggestedTipLive.value = suggestedTip
    const { tip, maxFeePerGas } = computeFees(baseFee, suggestedTip, fees)

    if(maxFeePerGas < baseFee + tip) throw new Error('Maximum fee must cover the base fee plus priority fee')
    if (asset) {
      const result = await callContract(api, from, to, data)
      if (result !== '0x' && decodeResult('bool', result) !== 'true') throw Error('Contract refused the transfer.')
    }
    const estimate = await estimateGas(api, { from, to: to || undefined, value: `0x${valueShor.toString(16)}`, data })
    if (api !== networkStore.getApiUrl() || chainId !== networkStore.chainId) throw Error('Network changed. Review a new transaction.')
    if (selectedWalletId.value !== wallet.id) throw Error('Sender changed. Review a new transaction.')
    const gas = op === 'transfer' ? estimate : (estimate * 120n + 99n) / 100n

    draft.value = buildDraft({
      asset,
      operation: op,
      from,
      fromName,
      to,
      toName: (to && walletStore.getByAddress(to)?.name) || null,
      toUnchecksummed,
      data,
      valueShor,
      chainId,
      endpoint: api,
      nonce,
      baseFee,
      tip,
      gas,
      maxFeePerGas,
      balance,
      hasPendingFromSender: txStore.hasPendingFrom(from, chainId),
    })

    showConfirm.value = true
  } catch (err) {
    console.error('Send prep failed:', err)
    error.value = err instanceof Error ? err.message : 'Failed to prepare transaction'
    toastStore.showToast('Could not prepare transaction', 'error')
  } finally {
    isPreparing.value = false
  }
}

const closeConfirm = () => {
  if (isSending.value) return
  discardDraft()
}

const copyToClipboard = async (text: string, label: string) => {
  try {
    await navigator.clipboard.writeText(text)
    toastStore.showToast(`${label} copied`, 'success')
  } catch (err) {
    console.error('Copy failed:', err)
    toastStore.showToast(`Failed to copy ${label}`, 'error')
  }
}

const refreshBalance = async (qAddress: string) => {
  try {
    const wallet = walletStore.getByAddress(qAddress)
    if (!wallet) return
    const balance = await getBalance(networkStore.getApiUrl(), qAddress)
    walletStore.updateWallet(wallet.id, { balance })
  } catch (err) {
    console.error('Balance refresh failed:', err)
  }
}

const executeSend = async () => {
  const d = draft.value
  const hexSeed = unlockedHexSeed.value
  if (!d || !hexSeed || isSending.value) return
  if (d.warnings.length > 0 && !warningsAcknowledged.value) return
  error.value = ''
  isSending.value = true

  try {
    const api = networkStore.getApiUrl()
    if (api !== d.endpoint || networkStore.chainId !== d.chainId || await getChainId(api) !== d.chainId) throw Error('Network changed or RPC Chain ID mismatch. Review a new transaction.')
    // Refuses unless the seed controls d.from, and re-checks the signed bytes.
    const { rawTransaction, hash } = await signDraft(d, hexSeed)
    if (api !== networkStore.getApiUrl() || d.chainId !== networkStore.chainId) throw Error('Network changed. Review a new transaction.')

    // Recorded under the locally computed hash before broadcast, so a lost
    // reply cannot hide a transaction the node accepted.
    recordSent(d, hash)
    let hashConfirmed: boolean
    try {
      hashConfirmed = await sendRawTransaction(api, rawTransaction, hash)
    } catch (err) {
      // An explicit JSON-RPC error means the node rejected it.
      if (err instanceof RpcError) txStore.remove(hash)
      throw err
    }
    afterBroadcast(d, hash, hashConfirmed)
  } catch (err) {
    console.error('Send failed:', err)
    error.value = err instanceof Error ? err.message : 'Send failed'
    toastStore.showToast('Send failed', 'error')
    discardDraft()
  } finally {
    clearSecret()
    isSending.value = false
  }
}
</script>
