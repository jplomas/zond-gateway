<template>
  <div class="w-full h-2 flex">
    <div 
      v-for="(color, index) in dividerColors" 
      :key="index"
      class="flex-1"
      :style="{ backgroundColor: color }"
    ></div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  address: string
}>()

// Convert hex to color with better contrast
const hexToColor = (hex: string): string => {
  // Remove 'Q' prefix if present
  const cleanHex = hex.startsWith('Q') ? hex.slice(1) : hex

  // Convert hex to HSL for better color control
  const r = Number.parseInt(cleanHex.slice(0, 2), 16) / 255
  const g = Number.parseInt(cleanHex.slice(2, 4), 16) / 255
  const b = Number.parseInt(cleanHex.slice(4, 6), 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0)
        break
      case g:
        h = (b - r) / d + 2
        break
      case b:
        h = (r - g) / d + 4
        break
    }
    h /= 6
  }

  // Adjust saturation and lightness for better visibility
  const adjustedS = Math.min(s * 1.5, 1)
  const adjustedL = Math.min(l * 1.2, 0.9)

  return `hsl(${h * 360}, ${adjustedS * 100}%, ${adjustedL * 100}%)`
}

// Generate colors for the divider
const dividerColors = computed(() => {
  const address = props.address || ''
  const last72Chars = address.slice(-72)
  const colors: string[] = []

  // Create 12 segments for the divider
  for (let i = 0; i < 12; i++) {
    const start = i * 6
    const hex = last72Chars.slice(start, start + 6).padEnd(6, '0')
    colors.push(hexToColor(hex))
  }

  return colors
})
</script> 