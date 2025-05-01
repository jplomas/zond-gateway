<template>
  <div class="flex flex-col items-center">
    <!-- QR Code Section (only shown when QR code is enabled) -->
    <div v-if="showQrCodeProp" class="flex-shrink-0">
      <svg 
        :width="size * 1.88" 
        :height="size * 1.88" 
        viewBox="0 0 33.6 33.6" 
        class="rounded-lg border border-border-color cursor-pointer hover:opacity-90 transition-opacity"
        @click="$emit('qr-code-click')"
      >
        <!-- QR Code area -->
        <rect
          x="8.4"
          y="8.4"
          width="16.8"
          height="16.8"
          fill="white"
          rx="1"
        />

        <!-- QR Code -->
        <g v-if="qrCodeSvg" v-html="qrCodeSvg" transform="scale(0.66) translate(1,2)"></g>
      </svg>
    </div>

    <!-- Colored Identifier (shown in sidebar when enabled) -->
    <ColoredIdentifier 
      v-if="showSidebarIdentifier && showColoredIds && !showQrCodeProp" 
      :address="address" 
      class="mt-1"
    />
  </div>
</template>

<script setup lang="ts">
import { useSettingsStore } from '@/stores/settings'
import QRCode from 'qrcode'
import { computed, onMounted, ref, watch } from 'vue'
import ColoredIdentifier from './ColoredIdentifier.vue'

const props = defineProps<{
  address: string
  size?: number
  showSidebarIdentifier?: boolean
  showQrCode?: boolean
}>()

defineEmits<{
  'qr-code-click': []
}>()

const settingsStore = useSettingsStore()
const showColoredIds = computed(() => settingsStore.showColoredWalletIds)
const showQrCodeProp = computed(
  () => props.showQrCode ?? settingsStore.showWalletQrCode
)
const size = props.size || 24
const qrCodeSvg = ref('')

// Generate QR code helper function
const generateQrCode = async () => {
  if (!props.address) {
    console.log('No address provided for QR code generation')
    return
  }

  try {
    console.log('Generating QR code for address:', props.address)
    const qrCode = await QRCode.toString(props.address, {
      type: 'svg',
      margin: 0,
      width: 24,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    })

    const svgContent = qrCode
      .replace(/<svg[^>]*>/, '')
      .replace(/<\/svg>/, '')
      .replace(/width="[^"]*"/, '')
      .replace(/height="[^"]*"/, '')
      .replace(/viewBox="[^"]*"/, '')

    qrCodeSvg.value = svgContent
    console.log('QR code generated successfully')
  } catch (err) {
    console.error('Failed to generate QR code:', err)
  }
}

// Generate QR code on mount if enabled
onMounted(async () => {
  console.log('WalletIcon mounted:', {
    showQrCodeProp: showQrCodeProp.value,
    showSidebarIdentifier: props.showSidebarIdentifier,
    address: props.address,
    showColoredIds: showColoredIds.value,
  })
  if (showQrCodeProp.value) {
    await generateQrCode()
  }
})

// Watch for settings changes
watch(
  () => showQrCodeProp.value,
  async newValue => {
    console.log('QR code setting changed:', newValue)
    if (newValue) {
      await generateQrCode()
    }
  },
  { immediate: true }
)

// Watch for address changes
watch(
  () => props.address,
  async newAddress => {
    console.log('Address changed:', newAddress)
    if (showQrCodeProp.value && newAddress) {
      await generateQrCode()
    }
  },
  { immediate: true }
)

// Watch for settings changes
watch(
  () => settingsStore.showColoredWalletIds,
  newValue => {
    console.log('Colored IDs setting changed:', newValue)
  },
  { immediate: true }
)

// Watch for sidebar identifier changes
watch(
  () => props.showSidebarIdentifier,
  newValue => {
    console.log('Sidebar identifier changed:', newValue)
  },
  { immediate: true }
)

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