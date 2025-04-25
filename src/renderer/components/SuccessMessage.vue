<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="transform translate-y-2 opacity-0"
    enter-to-class="transform translate-y-0 opacity-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="transform translate-y-0 opacity-100"
    leave-to-class="transform translate-y-2 opacity-0"
  >
    <div v-if="show" class="fixed bottom-4 right-4 bg-[var(--qrl-blue)] text-white px-4 py-2 rounded-lg shadow-lg z-50 flex items-center gap-2">
      <Check class="w-4 h-4" />
      <span>{{ message }}</span>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Check } from 'lucide-vue-next'

const props = defineProps<{
  message: string
  duration?: number
}>()

const show = ref(true)
const duration = props.duration || 2000

onMounted(() => {
  setTimeout(() => {
    show.value = false
  }, duration)
})
</script> 