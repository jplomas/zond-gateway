<template>
  <div class="mt-2 relative">
    <div class="flex items-center justify-between mb-1">
      <span class="text-sm text-text-secondary">OTS Keys:</span>
      <span class="text-sm text-text-secondary">
        {{ otsKeysUsed.filter(used => used > 0).length }}/{{ otsKeysUsed.length }} used
      </span>
    </div>
    <div class="overflow-x-auto pb-1 max-w-full">
      <div class="grid grid-rows-4 gap-1 min-w-0">
        <div 
          v-for="(used, index) in otsKeysUsed" 
          :key="index"
          class="relative w-2 h-2 rounded-full flex-shrink-0 cursor-pointer"
          :class="{
            'bg-red-500': used > 0,
            'bg-gray-300 dark:bg-gray-700': used === 0
          }"
          @mouseenter="showTooltip(index, $event)"
          @mouseleave="hideTooltip"
        ></div>
      </div>
    </div>
    
    <!-- Custom Tooltip -->
    <div 
      v-if="tooltipVisible" 
      class="fixed z-50 bg-white dark:bg-gray-800 text-text-primary px-2 py-1 rounded text-xs shadow-lg border border-border-color"
      :style="tooltipStyle"
    >
      OTS Key {{ tooltipIndex + 1 }}: {{ otsKeysUsed[tooltipIndex] > 0 ? 'used' : 'available' }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

// Define props
const props = defineProps<{
  otsKeysUsed: number[]
}>()

// Tooltip state
const tooltipVisible = ref(false)
const tooltipIndex = ref(0)
const tooltipPosition = ref({ x: 0, y: 0 })

// Computed style for tooltip
const tooltipStyle = computed(() => ({
  left: `${tooltipPosition.value.x}px`,
  top: `${tooltipPosition.value.y}px`,
  transform: 'translate(10px, 10px)'
}))

// Show tooltip on hover
const showTooltip = (index: number, event: MouseEvent) => {
  tooltipIndex.value = index
  tooltipPosition.value = {
    x: event.pageX,
    y: event.pageY
  }
  tooltipVisible.value = true
}

// Hide tooltip when mouse leaves
const hideTooltip = () => {
  tooltipVisible.value = false
}
</script>

<style scoped>
/* Custom scrollbar for the OTS keys container */
.overflow-x-auto::-webkit-scrollbar {
  height: 4px;
}

.overflow-x-auto::-webkit-scrollbar-track {
  background: var(--bg-secondary);
  border-radius: 2px;
}

.overflow-x-auto::-webkit-scrollbar-thumb {
  background: var(--border-color);
  border-radius: 2px;
}

.overflow-x-auto::-webkit-scrollbar-thumb:hover {
  background: var(--text-secondary);
}

/* Grid layout for OTS keys */
.grid-rows-4 {
  grid-template-rows: repeat(4, minmax(0, 1fr));
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: min-content;
}
</style> 