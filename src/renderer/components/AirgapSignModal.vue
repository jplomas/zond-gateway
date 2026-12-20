<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader,
  Send as SendIcon,
  Smartphone,
  Upload,
  X,
} from '@lucide/vue'
import QrFrames from '@/components/QrFrames.vue'
import QrScanner from '@/components/QrScanner.vue'
import type { QrFrame } from '@/utils/qr'
import { encodeMessage, validateUnsignedTx, verifySignedReply } from '@/utils/latch/protocol.js'
import { TransactionFactory } from '@theqrl/web3-qrl-accounts'
import QRCode from 'qrcode'
import { sendRawTransaction, getChainId } from '@/helpers/rpc'
import { txHashFromRaw } from '@/helpers/sendDraft'
import { useNetworkStore } from '@/stores/network'
import { useToastStore } from '@/stores/toast'

// The subset of the send draft the airgap flow needs. Structurally compatible
// with SendScreen's SendDraft.
interface UnsignedDraft {
  asset?: { description: string; destination: string }
  from: string
  to: string
  toName: string | null
  amountQrl: string
  maxFeeQrl: string
  chainId: string
  endpoint: string
  txData: Record<string, unknown>
}

// The validated request retained while its QR is displayed.
interface UnsignedRequest {
  type: string
  version: number
  operation: string
  tx: Record<string, unknown> & { chainId: string }
}

const props = defineProps<{
  modelValue: boolean
  draft: UnsignedDraft | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'broadcast', txHash: string, hashConfirmed: boolean): void
}>()

const networkStore = useNetworkStore()
const toastStore = useToastStore()

const step = ref<'display' | 'scan' | 'confirm'>('display')
const frames = ref<QrFrame[]>([])
const isBuilding = ref(false)
const isBroadcasting = ref(false)
const error = ref('')
const showManual = ref(false)
const manualInput = ref('')
const signedRaw = ref('')
// The draft this modal was opened for. The summary is rendered from this
// snapshot, the same object the QR request is built from, not the live prop.
const shown = ref<UnsignedDraft | null>(null)
let expectedRequest: UnsignedRequest | null = null
let expectedEndpoint = ''
let buildGeneration = 0
const scannerRef = ref<InstanceType<typeof QrScanner> | null>(null)

async function buildFrames() {
  const draft = props.draft
  shown.value = draft
  if (!draft) return
  const generation = ++buildGeneration
  isBuilding.value = true
  error.value = ''
  try {
    // Match the offline signer's envelope. `from` is added for the signer's
    // review screen; signing itself recovers it from the signature.
    const tx: Record<string, unknown> = { ...draft.txData, from: draft.from }
    const operation = tx.to == null ? 'deploy' : tx.data && tx.data !== '0x' ? 'call' : 'transfer'
    const envelope = { type: 'qrl-unsigned-tx', version: 1, operation, tx }
    validateUnsignedTx(envelope, {address: tx.from, addressHexLength:128, chainIds:new Set([BigInt(String(tx.chainId))])})
    const retained = JSON.parse(JSON.stringify(envelope))
    const endpoint = networkStore.getApiUrl()
    if (endpoint !== draft.endpoint || networkStore.chainId !== tx.chainId) throw new Error('Network changed. Build a new signing request.')
    const strings = await encodeMessage(envelope)
    const builtFrames = await Promise.all(strings.map(async (text: string, i: number) => ({ dataUrl:await QRCode.toDataURL(text,{errorCorrectionLevel:'M',margin:4,width:640}),page:i+1,totalPages:strings.length })))
    if (generation !== buildGeneration || !props.modelValue) return
    expectedRequest = retained
    expectedEndpoint = endpoint
    frames.value = builtFrames
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Failed to build QR codes'
  } finally {
    isBuilding.value = false
  }
}

function proceedToScan() {
  step.value = 'scan'
  error.value = ''
}

function backToDisplay() {
  scannerRef.value?.reset()
  signedRaw.value = ''
  step.value = 'display'
  error.value = ''
  showManual.value = false
  manualInput.value = ''
}

// Accept only a version-matched envelope for the retained request.
function extractRawTransaction(input: string): string {
  if (step.value !== 'scan' || !expectedRequest) throw new Error('No pending signing request')
  if (input.length > 250000) throw new Error('Signed transaction is too large')
  const message = JSON.parse(input)
  return verifySignedReply(message, expectedRequest, (raw: string) =>
    TransactionFactory.fromSerializedData(Uint8Array.from(raw.slice(2).match(/../g)!, x => parseInt(x,16))))
}

// Validate the scanned/pasted signed tx and move to the final confirm step.
// Broadcasting only happens after the user confirms in confirmBroadcast().
function handleSignedPayload(input: string) {
  let rawTransaction: string
  try {
    rawTransaction = extractRawTransaction(input)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Invalid signed transaction'
    return
  }
  signedRaw.value = rawTransaction
  error.value = ''
  step.value = 'confirm'
}

async function confirmBroadcast() {
  if (!signedRaw.value || isBroadcasting.value) return
  isBroadcasting.value = true
  error.value = ''
  try {
    if (!expectedRequest) throw new Error('No pending signing request')
    if (networkStore.getApiUrl() !== expectedEndpoint || networkStore.chainId !== expectedRequest.tx.chainId) throw new Error('Network changed. Build a new signing request.')
    const chainId = await getChainId(expectedEndpoint)
    if (BigInt(chainId) !== BigInt(expectedRequest.tx.chainId)) throw new Error('RPC chain ID no longer matches the signed transaction')
    if (networkStore.getApiUrl() !== expectedEndpoint || networkStore.chainId !== chainId) throw new Error('Network changed. Build a new signing request.')
    // The hash is computed locally from the verified signed bytes; the
    // endpoint's reply is only compared with it.
    const txHash = txHashFromRaw(signedRaw.value)
    const hashConfirmed = await sendRawTransaction(expectedEndpoint, signedRaw.value, txHash)
    emit('broadcast', txHash, hashConfirmed)
    isBroadcasting.value = false
    close()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Broadcast failed'
    toastStore.showToast('Broadcast failed', 'error')
  } finally {
    isBroadcasting.value = false
  }
}

function backFromConfirm() {
  signedRaw.value = ''
  error.value = ''
  step.value = 'scan'
}

function onScanned(decoded: string) {
  handleSignedPayload(decoded)
}

function submitManual() {
  if (!manualInput.value.trim()) return
  handleSignedPayload(manualInput.value)
}

async function onFilePicked(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    manualInput.value = (await file.text()).trim()
    showManual.value = true
  } catch {
    error.value = 'Could not read file'
  }
}

function close() {
  // Not while a broadcast is in flight: its outcome must reach the history.
  if (isBroadcasting.value) return
  buildGeneration++
  expectedRequest = null
  emit('update:modelValue', false)
}

watch(
  () => props.modelValue,
  open => {
    if (open) {
      step.value = 'display'
      error.value = ''
      showManual.value = false
      manualInput.value = ''
      signedRaw.value = ''
      expectedRequest = null
      frames.value = []
      buildFrames()
    } else {
      buildGeneration++
      expectedRequest = null
      scannerRef.value?.reset()
      frames.value = []
      signedRaw.value = ''
    }
  }
)
</script>

<template>
  <div
    v-if="modelValue"
    class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto"
  >
    <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-lg w-full shadow-card">
      <!-- Header -->
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-semibold text-text-primary flex items-center gap-2">
          <Smartphone class="w-5 h-5 text-[var(--accent-color)]" />
          {{
            step === 'display'
              ? 'Sign on your phone'
              : step === 'scan'
                ? 'Scan signed transaction'
                : 'Confirm & broadcast'
          }}
        </h2>
        <button
          type="button"
          @click="close"
          class="p-2 text-text-secondary hover:text-text-primary transition-colors"
          aria-label="Close"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Step 1: display unsigned tx as QR -->
      <div v-if="step === 'display'" class="space-y-4">
        <p class="text-sm text-text-secondary">
          Open the offline signer on your airgapped phone and scan the code below. The phone signs
          the transaction locally — nothing is broadcast until you scan the signed result back and
          confirm.
        </p>

        <div v-if="shown" class="rounded-card border border-border-color overflow-hidden text-sm">
          <div class="px-4 py-2.5 flex items-center justify-between border-b border-border-color/70">
            <span class="text-text-secondary text-xs font-medium uppercase tracking-wide">Amount</span>
            <span class="text-text-primary font-semibold tabular-nums">{{ shown.amountQrl }} QRL</span>
          </div>
          <div class="px-4 py-2.5 border-b border-border-color/70">
            <div class="text-text-secondary text-xs font-medium uppercase tracking-wide mb-1">To</div>
            <div v-if="shown.toName" class="text-text-primary font-medium">{{ shown.toName }}</div>
            <div class="font-mono text-xs text-text-secondary break-all">{{ shown.to || 'New contract deployment' }}</div>
          </div>
          <div v-if="shown.txData.data && shown.txData.data !== '0x'" class="px-4 py-2.5 border-b border-border-color/70 text-xs text-text-secondary">
            <p v-if="shown.asset" class="break-all">{{ shown.asset.description }} · {{ shown.asset.destination }}</p>
            <p>{{ shown.to ? 'Contract call' : 'Contract deployment' }}. Verify the complete data on Latch before signing.</p>
            <details class="mt-2">
              <summary class="cursor-pointer">View complete transaction data</summary>
              <pre class="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-all font-mono">{{ shown.txData.data }}</pre>
            </details>
          </div>
          <div class="px-4 py-2.5 flex items-center justify-between">
            <span class="text-text-secondary text-xs font-medium uppercase tracking-wide">Network fee (max)</span>
            <span class="text-text-primary tabular-nums">{{ shown.maxFeeQrl }} QRL</span>
          </div>
        </div>

        <div v-if="isBuilding" class="flex items-center justify-center gap-2 py-10 text-sm text-text-secondary">
          <Loader class="w-4 h-4 animate-spin" />
          Building QR codes…
        </div>
        <QrFrames v-else-if="frames.length" :codes="frames" />

        <div
          v-if="error"
          class="rounded-button border border-[var(--color-brand-danger)]/30 bg-[var(--color-brand-danger-soft)] p-3 text-sm text-[var(--color-brand-danger-hover)]"
        >
          {{ error }}
        </div>

        <div class="flex justify-end gap-3 pt-1">
          <button
            type="button"
            @click="close"
            class="bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary rounded-button px-4 py-2 font-medium border border-border-color transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="proceedToScan"
            :disabled="!frames.length"
            class="bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2 flex items-center gap-2 font-medium hover:bg-[var(--button-hover-bg)] disabled:opacity-50 transition-colors"
          >
            Done — scan signed tx
            <ArrowRight class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Step 2: scan signed tx back -->
      <div v-else-if="step === 'scan'" class="space-y-4">
        <p class="text-sm text-text-secondary">
          Point your camera at the QR codes shown by the phone. All frames are read automatically,
          then you'll review the transaction before broadcasting.
        </p>

        <div
          v-if="error"
          class="rounded-button border border-[var(--color-brand-danger)]/30 bg-[var(--color-brand-danger-soft)] p-3 text-sm text-[var(--color-brand-danger-hover)]"
        >
          {{ error }}
        </div>

        <QrScanner ref="scannerRef" @scanned="onScanned" />

        <!-- Camera-free fallback (paste / file) -->
        <div class="rounded-button border border-border-color">
          <button
            type="button"
            @click="showManual = !showManual"
            class="w-full flex items-center justify-between px-3 py-2 text-sm text-text-secondary hover:text-text-primary transition-colors"
          >
            <span class="flex items-center gap-2"><Upload class="w-4 h-4" /> Can't use the camera? Paste or load the signed tx</span>
            <span class="text-xs">{{ showManual ? '−' : '+' }}</span>
          </button>
          <div v-if="showManual" class="px-3 pb-3 space-y-2 border-t border-border-color/70 pt-3">
            <textarea
              v-model="manualInput"
              rows="3"
              placeholder='{"type":"qrl-signed-tx","version":2,"rawTransaction":"0x…"}'
              class="w-full p-2 rounded-button border border-border-color bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)] font-mono text-xs"
              autocomplete="off"
              spellcheck="false"
            ></textarea>
            <div class="flex items-center gap-2">
              <label
                class="cursor-pointer text-xs text-text-secondary hover:text-text-primary flex items-center gap-1.5 rounded-button border border-border-color px-2.5 py-1.5 transition-colors"
              >
                <Upload class="w-3.5 h-3.5" />
                Load file
                <input type="file" accept=".json,.txt,application/json,text/plain" class="hidden" @change="onFilePicked" />
              </label>
              <button
                type="button"
                @click="submitManual"
                :disabled="!manualInput.trim()"
                class="ml-auto bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button px-3 py-1.5 text-sm font-medium hover:bg-[var(--button-hover-bg)] disabled:opacity-50 transition-colors"
              >
                Continue
              </button>
            </div>
          </div>
        </div>

        <div class="flex justify-start pt-1">
          <button
            type="button"
            @click="backToDisplay"
            class="text-text-secondary hover:text-text-primary rounded-button px-4 py-2 font-medium flex items-center gap-2 transition-colors"
          >
            <ArrowLeft class="w-4 h-4" />
            Back to QR
          </button>
        </div>
      </div>

      <!-- Step 3: final confirmation before broadcast -->
      <div v-else class="space-y-4">
        <div class="flex items-center gap-2 rounded-button border border-[var(--color-brand-success)]/30 bg-[var(--color-brand-success-soft)] p-3 text-sm text-[var(--color-brand-success-hover)]">
          <CheckCircle2 class="w-4 h-4 flex-shrink-0" />
          Signed transaction received. Review the details, then broadcast.
        </div>

        <div v-if="shown" class="rounded-card border border-border-color overflow-hidden text-sm">
          <div class="px-4 py-2.5 flex items-center justify-between border-b border-border-color/70">
            <span class="text-text-secondary text-xs font-medium uppercase tracking-wide">Amount</span>
            <span class="text-text-primary font-semibold tabular-nums">{{ shown.amountQrl }} QRL</span>
          </div>
          <div class="px-4 py-2.5 border-b border-border-color/70">
            <div class="text-text-secondary text-xs font-medium uppercase tracking-wide mb-1">To</div>
            <div v-if="shown.toName" class="text-text-primary font-medium">{{ shown.toName }}</div>
            <div class="font-mono text-xs text-text-secondary break-all">{{ shown.to || 'New contract deployment' }}</div>
          </div>
          <div v-if="shown.txData.data && shown.txData.data !== '0x'" class="px-4 py-2.5 border-b border-border-color/70 text-xs text-text-secondary">
            <p v-if="shown.asset" class="break-all">{{ shown.asset.description }} · {{ shown.asset.destination }}</p>
            <p>{{ shown.to ? 'Contract call' : 'Contract deployment' }}. Verify the complete data on Latch before signing.</p>
            <details class="mt-2">
              <summary class="cursor-pointer">View complete transaction data</summary>
              <pre class="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-all font-mono">{{ shown.txData.data }}</pre>
            </details>
          </div>
          <div class="px-4 py-2.5 border-b border-border-color/70">
            <div class="text-text-secondary text-xs font-medium uppercase tracking-wide mb-1">From</div>
            <div class="font-mono text-xs text-text-secondary break-all">{{ shown.from }}</div>
          </div>
          <div class="px-4 py-2.5 flex items-center justify-between">
            <span class="text-text-secondary text-xs font-medium uppercase tracking-wide">Network fee (max)</span>
            <span class="text-text-primary tabular-nums">{{ shown.maxFeeQrl }} QRL</span>
          </div>
        </div>

        <div
          v-if="error"
          class="rounded-button border border-[var(--color-brand-danger)]/30 bg-[var(--color-brand-danger-soft)] p-3 text-sm text-[var(--color-brand-danger-hover)]"
        >
          {{ error }}
        </div>

        <div class="rounded-button border border-[var(--color-brand-warning)]/30 bg-[var(--color-brand-warning-soft)] p-3 text-xs text-[var(--color-brand-warning-hover)] flex items-start gap-2">
          <AlertTriangle class="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          <span class="text-pretty">Once broadcast, the transaction can't be reversed. Double-check the recipient address.</span>
        </div>

        <div class="flex justify-between gap-3 pt-1">
          <button
            type="button"
            @click="backFromConfirm"
            :disabled="isBroadcasting"
            class="text-text-secondary hover:text-text-primary rounded-button px-4 py-2 font-medium flex items-center gap-2 disabled:opacity-50 transition-colors"
          >
            <ArrowLeft class="w-4 h-4" />
            Back
          </button>
          <button
            type="button"
            @click="confirmBroadcast"
            :disabled="isBroadcasting"
            class="bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button px-4 py-2 flex items-center gap-2 font-medium hover:bg-[var(--button-hover-bg)] disabled:opacity-50 transition-colors"
          >
            <Loader v-if="isBroadcasting" class="w-4 h-4 animate-spin" />
            <SendIcon v-else class="w-4 h-4" />
            {{ isBroadcasting ? 'Broadcasting…' : 'Broadcast transaction' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
