<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { hexToColor } from '@/helpers/hexcolor'
import { useSettingsStore } from '@/stores/settings'
import {
  BLOCKIES_GRID,
  DEFAULT_IDENTICON_STYLE,
  IDENTICON_STYLES,
  ZONDICON_GRID,
  blockiesBackground,
  blockiesCells,
  emojiFor,
  geometricCells,
  ringSegments,
  zondiconCells,
  type IdenticonStyle,
} from '@/helpers/identiconStyles'

const props = defineProps<{
  hex: string | null
  size: number
  /** Overrides the style chosen in Settings (used for the previews there). */
  variant?: IdenticonStyle
}>()

const settingsStore = useSettingsStore()
// Anything but a known style draws the default, so an icon is never blank.
const style = computed<IdenticonStyle>(() => {
  const chosen = props.variant ?? settingsStore.identiconStyle
  return IDENTICON_STYLES.includes(chosen) ? chosen : DEFAULT_IDENTICON_STYLE
})
const isCanvas = computed(() => style.value === 'zondicon' || style.value === 'blockies')

const canvas = ref<HTMLCanvasElement | null>(null)
const BACKGROUND = '#f3f4f6'

// Both pixel styles are a mirrored grid: the left half is computed, the right
// half reflects it.
function draw() {
  const el = canvas.value
  if (!el || !props.hex || !isCanvas.value) return
  const zondicon = style.value === 'zondicon'
  const grid = zondicon ? ZONDICON_GRID : BLOCKIES_GRID
  const cells = zondicon ? zondiconCells(props.hex) : blockiesCells(props.hex)
  const cellPx = 20
  el.width = grid * cellPx
  el.height = grid * cellPx
  const ctx = el.getContext('2d')
  if (!ctx) return

  ctx.fillStyle = zondicon ? BACKGROUND : blockiesBackground(props.hex)
  ctx.fillRect(0, 0, el.width, el.height)
  ctx.fillStyle = hexToColor(props.hex)
  const half = Math.ceil(grid / 2)
  for (let row = 0; row < grid; row++) {
    for (let col = 0; col < half; col++) {
      if (!cells[row * half + col]) continue
      ctx.fillRect(col * cellPx, row * cellPx, cellPx, cellPx)
      ctx.fillRect((grid - 1 - col) * cellPx, row * cellPx, cellPx, cellPx)
    }
  }
}

const geometric = computed(() => (props.hex && style.value === 'geometric' ? geometricCells(props.hex) : []))
const ring = computed(() => (props.hex && style.value === 'ring' ? ringSegments(props.hex) : []))
const emoji = computed(() => (props.hex && style.value === 'emoji' ? emojiFor(props.hex) : ''))

const box = computed(() => ({ width: props.size + 'px', height: props.size + 'px' }))
const FRAME = 'block shrink-0 rounded-md outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10'

onMounted(draw)
// Redraw when the address or the chosen style changes. The canvas is created
// by the template, so draw after it has been rendered.
watch([() => props.hex, style], draw, { flush: 'post' })
</script>

<template>
  <div v-if="!hex" :class="[FRAME, 'bg-bg-secondary']" :style="box" />

  <canvas
    v-else-if="isCanvas"
    ref="canvas"
    :class="FRAME"
    :style="{ ...box, imageRendering: 'pixelated' }"
  />

  <svg v-else-if="style === 'geometric'" :class="FRAME" :style="{ ...box, background: BACKGROUND }" viewBox="-2 -2 34 34">
    <template v-for="(cell, i) in geometric" :key="i">
      <circle
        v-if="cell.shape === 'circle'"
        :cx="cell.cx"
        :cy="cell.cy"
        :r="cell.r"
        :fill="cell.filled ? cell.color : 'none'"
        :stroke="cell.color"
        stroke-width="1"
      />
      <polygon v-else :points="cell.points" :fill="cell.filled ? cell.color : 'none'" :stroke="cell.color" stroke-width="1" />
    </template>
  </svg>

  <svg v-else-if="style === 'ring'" :class="FRAME" :style="{ ...box, background: BACKGROUND }" viewBox="0 0 36 36">
    <circle
      v-for="(segment, i) in ring"
      :key="i"
      cx="18"
      cy="18"
      r="14"
      fill="none"
      :stroke="segment.color"
      stroke-width="5"
      :stroke-dasharray="segment.dash"
      :stroke-dashoffset="segment.offset"
    />
  </svg>

  <span
    v-else
    :class="[FRAME, 'inline-flex items-center justify-center select-none']"
    :style="{ ...box, background: BACKGROUND, fontSize: size * 0.62 + 'px', lineHeight: 1 }"
    role="img"
    aria-hidden="true"
  >{{ emoji }}</span>
</template>
