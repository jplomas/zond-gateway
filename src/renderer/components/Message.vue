<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="transform translate-y-2 opacity-0"
    enter-to-class="transform translate-y-0 opacity-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="transform translate-y-0 opacity-100"
    leave-to-class="transform translate-y-2 opacity-0"
  >
    <div 
      v-if="show" 
      :class="[
        'fixed bottom-4 right-4 text-white px-4 py-2 rounded-button shadow-lg z-[9999] flex items-center gap-2',
        messageClasses[type || 'success']
      ]"
    >
      <component :is="icon" class="w-4 h-4" />
      <span>{{ message }}</span>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { AlertTriangle, Check, Info, X } from 'lucide-vue-next'
import { computed, onUnmounted, ref, watch } from 'vue'

type MessageType = 'success' | 'error' | 'warning' | 'info'

const props = defineProps<{
  message: string
  type?: MessageType
  duration?: number
  show?: boolean
}>()

const emit = defineEmits<(e: 'close') => void>()

const internalShow = ref(true)
const duration = props.duration || 2000

const messageClasses = {
  success: 'bg-[var(--qrl-blue)]',
  error: 'bg-[var(--error-color)]',
  warning: 'bg-yellow-500',
  info: 'bg-gray-500',
}

const icon = computed(() => {
  const icons = {
    success: Check,
    error: X,
    warning: AlertTriangle,
    info: Info,
  }
  return icons[props.type || 'success']
})

let timeoutId: number | null = null

const resetMessage = () => {
  if (timeoutId) {
    clearTimeout(timeoutId)
  }
  internalShow.value = true
  timeoutId = window.setTimeout(() => {
    internalShow.value = false
    emit('close')
  }, duration)
}

// Watch for show prop changes
watch(
  () => props.show,
  newValue => {
    if (newValue) {
      resetMessage()
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  if (timeoutId) {
    clearTimeout(timeoutId)
  }
})
</script> 