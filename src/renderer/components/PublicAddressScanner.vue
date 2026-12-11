<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { Html5Qrcode } from 'html5-qrcode'
import { validateQrlAddress } from '@/utils/latch/address.js'
const emit = defineEmits<{ (e: 'scanned', address: string): void }>()
const id = `public-address-${crypto.randomUUID()}`
const active = ref(false)
const error = ref('')
const stopping = ref(false)
let scanner: Html5Qrcode | null = null
let starting: Promise<unknown> | null = null
let disposed = false
let accepting = false
let generation = 0
async function stop() {
  generation++
  stopping.value = true
  active.value = false
  const current = scanner
  scanner = null
  try { await starting } catch { /* permission was denied */ }
  if (current) {
    try { if (current.isScanning) await current.stop() } catch { /* already stopped */ }
    try { current.clear() } catch { /* view removed */ }
  }
  stopping.value = false
}
async function accept(value: string) {
  if (disposed || accepting || !active.value) return
  let address: string
  try {
    // Only a plain public address is accepted here, never a seed or transaction.
    address = validateQrlAddress(value)
  } catch {
    error.value = 'This QR is not a valid QRL v2.0 public address. Show the public address QR in Latch.'
    return
  }
  accepting = true
  const currentGeneration = generation
  await stop()
  if (!disposed && generation === currentGeneration + 1) emit('scanned', address)
  accepting = false
}
async function start() {
  if (active.value || starting || stopping.value || disposed) return
  active.value = true
  error.value = ''
  const currentGeneration = generation
  try {
    scanner = new Html5Qrcode(id, { verbose: false })
    starting = scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 250, height: 250 } }, accept, () => {})
    await starting
  } catch {
    if (!disposed && generation === currentGeneration) {
      error.value = 'Camera unavailable. Allow camera access in system settings, or paste the public address below.'
      await stop()
    }
  } finally { starting = null }
}
onBeforeUnmount(() => { disposed = true; void stop() })
</script>
<template>
  <div class="space-y-3">
    <p class="text-sm text-text-secondary">Scan the public address QR shown by Latch. This adds an address-only wallet; private keys stay on the offline device.</p>
    <div :id="id" class="overflow-hidden rounded-card"></div>
    <p v-if="error" role="alert" class="text-sm text-red-500">{{ error }}</p>
    <button v-if="!active" :disabled="stopping" type="button" @click="start" class="w-full rounded-button border border-border-color px-3 py-2 text-text-primary hover:bg-bg-secondary">Scan public address QR</button>
    <button v-else type="button" @click="stop" class="w-full rounded-button border border-border-color px-3 py-2 text-text-primary hover:bg-bg-secondary">Stop camera</button>
  </div>
</template>
