<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { Pause, Play } from 'lucide-vue-next'
import type { QrFrame } from '@/utils/qr'

const props = withDefaults(
  defineProps<{
    codes: QrFrame[]
    alt?: string
  }>(),
  { alt: 'Transaction QR code' }
)

const SPEEDS = [
  { label: 'Slow', intervalMs: 900 },
  { label: 'Normal', intervalMs: 550 },
  { label: 'Fast', intervalMs: 300 },
]

const currentPage = ref(0)
const playing = ref(false)
const intervalMs = ref(550)
const totalPages = computed(() => props.codes.length)
const currentQR = computed(() => props.codes[currentPage.value] || null)

let timer: ReturnType<typeof setInterval> | null = null

function advance() {
  currentPage.value = (currentPage.value + 1) % totalPages.value
}
function prev() {
  stop()
  if (currentPage.value > 0) currentPage.value--
}
function next() {
  stop()
  if (currentPage.value < totalPages.value - 1) currentPage.value++
}
function goTo(i: number) {
  stop()
  currentPage.value = i
}

function restartTimer() {
  if (timer) clearInterval(timer)
  if (playing.value && totalPages.value > 1) {
    timer = setInterval(advance, intervalMs.value)
  }
}
function play() {
  playing.value = true
}
function stop() {
  playing.value = false
}
function toggle() {
  playing.value = !playing.value
}
function setIntervalMs(value: number) {
  intervalMs.value = value
}

watch([playing, intervalMs], restartTimer)
watch(
  totalPages,
  () => {
    currentPage.value = 0
    playing.value = totalPages.value > 1
  },
  { immediate: true }
)

function handleKeydown(e: KeyboardEvent) {
  if (totalPages.value <= 1) return
  if (e.key === 'ArrowLeft') prev()
  else if (e.key === 'ArrowRight') next()
  else if (e.key === ' ') {
    e.preventDefault()
    toggle()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  restartTimer()
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  if (timer) clearInterval(timer)
})

defineExpose({ play, stop })
</script>

<template>
  <div v-if="currentQR">
    <div class="flex justify-center">
      <div class="rounded-card bg-white p-3 border border-border-color shadow-card">
        <img :src="currentQR.dataUrl" :alt="alt" class="size-64" />
      </div>
    </div>

    <div v-if="totalPages > 1" class="mt-4">
      <div class="flex justify-center gap-1.5 mb-2 flex-wrap">
        <button
          v-for="(_, i) in codes"
          :key="i"
          type="button"
          class="size-2.5 rounded-full transition-all"
          :class="i === currentPage ? 'bg-[var(--accent-color)] scale-125' : 'bg-border-color hover:opacity-70'"
          :aria-label="`Go to frame ${i + 1}`"
          @click="goTo(i)"
        ></button>
      </div>
      <p class="text-center text-sm text-text-secondary tabular-nums">{{ currentPage + 1 }} of {{ totalPages }}</p>

      <div class="mt-3 flex items-center justify-center gap-2">
        <button
          type="button"
          @click="toggle"
          class="inline-flex items-center gap-2 rounded-button bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] px-3 py-2 text-sm font-semibold hover:bg-[var(--button-hover-bg)] transition-colors"
        >
          <Pause v-if="playing" class="w-4 h-4" />
          <Play v-else class="w-4 h-4" />
          {{ playing ? 'Pause' : 'Play' }}
        </button>

        <div class="inline-flex overflow-hidden rounded-button border border-border-color">
          <button
            v-for="s in SPEEDS"
            :key="s.intervalMs"
            type="button"
            @click="setIntervalMs(s.intervalMs)"
            class="px-2.5 py-2 text-xs font-medium transition-colors"
            :class="intervalMs === s.intervalMs
              ? 'bg-[var(--accent-color)]/10 text-text-primary'
              : 'text-text-secondary hover:text-text-primary'"
          >
            {{ s.label }}
          </button>
        </div>
      </div>

      <div class="mt-3 flex gap-2">
        <button
          type="button"
          @click="prev"
          :disabled="currentPage === 0"
          class="flex-1 rounded-button px-3 py-2 text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-bg-secondary disabled:opacity-30 transition-colors"
        >
          Previous
        </button>
        <button
          type="button"
          @click="next"
          :disabled="currentPage === totalPages - 1"
          class="flex-1 rounded-button px-3 py-2 text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-bg-secondary disabled:opacity-30 transition-colors"
        >
          Next
        </button>
      </div>
      <p class="mt-2 text-center text-xs text-text-secondary">Space to play/pause · arrow keys to step</p>
    </div>
    <p v-else class="mt-3 text-center text-sm text-text-secondary">1 of 1</p>
  </div>
</template>
