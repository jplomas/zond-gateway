<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { hexToColor } from '@/helpers/hexcolor'

const props = defineProps<{
  hex: string | null
  size: number
}>()

const canvas = ref<HTMLCanvasElement | null>(null)

const GRID = 7
const INTERNAL = GRID * 20

interface PrngState { s0: number; s1: number; s2: number; s3: number }

function seedFromHex(hex: string): PrngState {
  let s0 = 0x12345678
  let s1 = 0x9abcdef0
  let s2 = 0xdeadbeef
  let s3 = 0xcafebabe
  for (let i = 0; i < hex.length; i += 2) {
    const b = parseInt(hex.substring(i, i + 2), 16) || 0
    s0 = ((s0 ^ b) * 0x01000193) >>> 0
    s1 = ((s1 ^ (b << 3)) * 0x01000193) >>> 0
    s2 = ((s2 ^ (b << 5)) * 0x01000193) >>> 0
    s3 = ((s3 ^ (b << 7)) * 0x01000193) >>> 0
  }
  return { s0, s1, s2, s3 }
}

function xorshift128(state: PrngState): number {
  let t = state.s3
  t ^= t << 11
  t ^= t >>> 8
  state.s3 = state.s2
  state.s2 = state.s1
  state.s1 = state.s0
  t ^= state.s0
  t ^= state.s0 >>> 19
  state.s0 = t >>> 0
  return state.s0
}

function draw() {
  const el = canvas.value
  if (!el || !props.hex) return

  const rng = seedFromHex(props.hex)
  const cellPx = INTERNAL / GRID

  el.width = INTERNAL
  el.height = INTERNAL
  const ctx = el.getContext('2d')
  if (!ctx) return

  const fg = hexToColor(props.hex)

  ctx.fillStyle = '#f3f4f6'
  ctx.fillRect(0, 0, INTERNAL, INTERNAL)

  const half = Math.ceil(GRID / 2)
  ctx.fillStyle = fg

  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < half; col++) {
      const val = xorshift128(rng)
      if (val & 1) {
        ctx.fillRect(col * cellPx, row * cellPx, cellPx, cellPx)
        const mirrorCol = GRID - 1 - col
        if (mirrorCol !== col) {
          ctx.fillRect(mirrorCol * cellPx, row * cellPx, cellPx, cellPx)
        }
      }
    }
  }
}

onMounted(draw)
watch(() => props.hex, draw)
</script>

<template>
  <canvas
    v-if="hex"
    ref="canvas"
    class="block rounded-md outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
    :style="{
      width: size + 'px',
      height: size + 'px',
      imageRendering: 'pixelated',
    }"
  />
  <div
    v-else
    class="block rounded-md bg-bg-secondary outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
    :style="{ width: size + 'px', height: size + 'px' }"
  />
</template>
