<template>
  <span
    class="inline-flex items-center gap-1 rounded-full border border-border-color bg-bg-primary px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-text-secondary shrink-0"
    title="Watch-only — a tracked address with no signing key stored here"
  >
    <Eye class="w-3 h-3" />
    <span v-if="!iconOnly">Watch</span>
  </span>
</template>

<script setup lang="ts">
import { Eye } from 'lucide-vue-next'

defineProps<{ iconOnly?: boolean }>()
</script>
