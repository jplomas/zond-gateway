<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { Camera, CheckCircle2 } from 'lucide-vue-next'
import { Html5Qrcode } from 'html5-qrcode'
import type { NormalizedQr } from '@/utils/qr'
import { Receiver, parseFrame } from '@/utils/latch/airgap-v1.js'
const strictReceiver = new Receiver()
let receiving = false
import { getCameraAccessStatus } from '@/helpers/camera'
import { buildAckFrame, generateAckQR } from '@/utils/qrAck'

// emitAck renders a live "ACK" QR of received frames for the phone to read, so
// it can re-show only what's missing and learn when the transfer is done. It's
// purely additive — a phone that ignores it just keeps cycling all frames.
const props = withDefaults(defineProps<{ emitAck?: boolean }>(), { emitAck: true })

// Emits the reassembled, decoded payload string (the inner JSON envelope).
const emit = defineEmits<{
  (e: 'scanned', payload: string): void
}>()

const READER_ID = 'qr-reader-airgap'

// Hold the full ACK QR up briefly after the last frame so the phone can read
// "complete" and stop on its own, before we hand off to the confirm step.
const COMPLETE_LINGER_MS = 1500

const isScanning = ref(false)
const scannedPages = ref(new Map<number, NormalizedQr>())
const totalPages = ref(0)
const sessionId = ref<string | null>(null)
const dataEncoding = ref<string | null>(null)
const error = ref('')
const lastScannedPage = ref<number | null>(null)
const flashActive = ref(false)
const ackQrDataUrl = ref('')
const complete = ref(false)

let html5QrCode: Html5Qrcode | null = null
let completeTimer: ReturnType<typeof setTimeout> | null = null

const scannedCount = computed(() => scannedPages.value.size)
const allScanned = computed(() => totalPages.value > 0 && scannedCount.value === totalPages.value)

// Regenerate the ACK QR whenever the received set or total changes.
watch([scannedCount, totalPages], async () => {
  if (!props.emitAck || totalPages.value <= 0) {
    ackQrDataUrl.value = ''
    return
  }
  const frame = buildAckFrame(scannedPages.value.keys(), totalPages.value, sessionId.value || undefined)
  ackQrDataUrl.value = await generateAckQR(frame)
})
const pageIndicators = computed(() => {
  if (totalPages.value === 0) return []
  return Array.from({ length: totalPages.value }, (_, i) => ({
    page: i + 1,
    scanned: scannedPages.value.has(i + 1),
  }))
})

async function startScanning() {
  error.value = ''
  isScanning.value = true
  await nextTick()

  try {
    html5QrCode = new Html5Qrcode(READER_ID)
    const config = { fps: 10, qrbox: { width: 250, height: 250 } }
    try {
      await html5QrCode.start({ facingMode: 'environment' }, config, onScanSuccess, () => {})
    } catch {
      const devices = await Html5Qrcode.getCameras()
      if (devices && devices.length > 0) {
        const backCam =
          devices.find(d => d.label.toLowerCase().includes('back')) || devices[devices.length - 1]
        await html5QrCode.start(backCam.id, config, onScanSuccess, () => {})
      } else {
        throw new Error('No cameras found')
      }
    }
  } catch (e) {
    const status = await getCameraAccessStatus()
    if (status === 'denied' || status === 'restricted') {
      error.value =
        'Camera access is blocked by your system. Enable it in your OS settings ' +
        '(macOS: System Settings → Privacy & Security → Camera; Windows: Settings → ' +
        'Privacy → Camera), then try again — or paste/load the signed transaction below.'
    } else {
      const detail = e instanceof Error ? e.message : String(e)
      error.value =
        `Could not start the camera (${detail}). You can also paste or load the ` +
        'signed transaction below.'
    }
    isScanning.value = false
  }
}

async function stopScanning() {
  if (html5QrCode) {
    try {
      await html5QrCode.stop()
    } catch {
      /* already stopped */
    }
    html5QrCode = null
  }
  isScanning.value = false
}

async function onScanSuccess(decodedText: string) {
  if (receiving || complete.value) return
  receiving = true
  try {
    const result = await strictReceiver.offer(decodedText)
    if (result === 'ignored' || result === 'duplicate') return
    if (result === 'conflict') { error.value = 'Different transfer scanned. Return to the original codes or start over.'; return }
    const frame = await parseFrame(decodedText)
    if (!frame) return
    totalPages.value = strictReceiver.total
    sessionId.value = strictReceiver.session
    scannedPages.value.set(frame.p, {page:frame.p,totalPages:frame.t,payload:frame.d,crc:'',sid:frame.s})
    scannedPages.value = new Map(scannedPages.value)
    error.value = ''
    if (result === 'complete') {
      const decoded = JSON.stringify(strictReceiver.message())
      complete.value = true
      await stopScanning()
      completeTimer = setTimeout(() => emit('scanned', decoded), COMPLETE_LINGER_MS)
    }
  } catch (e) {
    reset()
    error.value = e instanceof Error ? e.message : 'Invalid transfer'
  } finally { receiving = false }
}

function reset() {
  strictReceiver.reset()
  if (completeTimer) {
    clearTimeout(completeTimer)
    completeTimer = null
  }
  stopScanning()
  scannedPages.value = new Map()
  totalPages.value = 0
  sessionId.value = null
  dataEncoding.value = null
  error.value = ''
  lastScannedPage.value = null
  flashActive.value = false
  ackQrDataUrl.value = ''
  complete.value = false
}

onUnmounted(() => {
  if (completeTimer) clearTimeout(completeTimer)
  stopScanning()
})

defineExpose({ reset })
</script>

<template>
  <div>
    <div
      v-if="error"
      class="mb-4 rounded-button border border-[var(--color-brand-danger)]/30 bg-[var(--color-brand-danger-soft)] px-4 py-3"
    >
      <p class="text-sm text-[var(--color-brand-danger-hover)]">{{ error }}</p>
    </div>

    <div
      v-if="complete"
      class="mb-4 flex items-center gap-2 rounded-button border border-[var(--color-brand-success)]/30 bg-[var(--color-brand-success-soft)] px-4 py-3 text-sm text-[var(--color-brand-success-hover)]"
    >
      <CheckCircle2 class="w-4 h-4 flex-shrink-0" />
      All {{ totalPages }} frames received — you can stop your phone.
    </div>

    <div v-if="!isScanning && !allScanned && !complete">
      <button
        type="button"
        @click="startScanning"
        class="inline-flex w-full items-center justify-center gap-2 rounded-button bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] px-3 py-2.5 text-sm font-semibold hover:bg-[var(--button-hover-bg)] transition-colors"
      >
        <Camera class="w-5 h-5" />
        Start camera
      </button>
    </div>

    <div v-if="isScanning" class="relative">
      <div v-if="flashActive" class="absolute inset-0 z-10 rounded-card bg-[var(--color-brand-success)]/30 pointer-events-none"></div>

      <div v-if="totalPages > 0" class="mb-4">
        <div class="flex items-center justify-between mb-2">
          <span class="text-sm font-medium text-text-primary">Scanning</span>
          <span class="text-sm text-text-secondary tabular-nums">{{ scannedCount }} / {{ totalPages }}</span>
        </div>
        <div class="flex gap-1.5 flex-wrap">
          <div
            v-for="ind in pageIndicators"
            :key="ind.page"
            class="flex size-8 items-center justify-center rounded-button text-xs font-bold transition-all tabular-nums"
            :class="{
              'bg-[var(--color-brand-success)] text-white': ind.scanned,
              'bg-bg-secondary text-text-secondary': !ind.scanned,
              'ring-2 ring-[var(--accent-color)] scale-110': lastScannedPage === ind.page,
            }"
          >
            {{ ind.page }}
          </div>
        </div>
      </div>

      <div :id="READER_ID" class="mb-4 overflow-hidden rounded-card bg-bg-secondary"></div>

      <button
        type="button"
        @click="reset"
        class="w-full rounded-button px-3 py-2 text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors"
      >
        Stop camera
      </button>
    </div>

    <!-- "Transfer progress QR": a live snapshot of which frames we've read. The phone
         scans this on demand (back camera) to hide frames already sent. -->
    <div
      v-if="emitAck && totalPages > 0 && ackQrDataUrl"
      class="mt-4 rounded-card border border-border-color bg-bg-secondary p-3 text-center"
    >
      <p class="text-xs font-medium text-text-primary mb-2">Transfer progress QR</p>
      <img :src="ackQrDataUrl" alt="Transfer progress QR for phone" class="size-44 mx-auto rounded bg-white p-1.5" />
      <p class="mt-2 text-xs text-text-secondary text-pretty">
        On the sending device, choose Scan progress QR to skip frames already received.
        You do not need to keep both cameras lined up at once.
      </p>
    </div>
  </div>
</template>
