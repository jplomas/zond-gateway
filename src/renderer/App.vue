<template>
  <div id="loading" class="fixed inset-0 flex items-center justify-center bg-background">
    <div class="text-center">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
      <p class="text-text-primary">Loading QRL Wallet...</p>
    </div>
  </div>

  <div id="loaded" class="hidden">
    <ToastContainer />
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { useThemeStore } from '@/stores/theme'
import { onMounted } from 'vue'
import ToastContainer from '@/components/ToastContainer.vue'

const themeStore = useThemeStore()

onMounted(() => {
  // Apply theme on app mount
  themeStore.applyTheme()
})
</script>

<style>
@import './globals.css';

.app-container {
  min-height: 100vh;
  background-color: var(--bg-primary);
  color: var(--text-primary);
  transition: background-color 0.3s ease, color 0.3s ease;
}

#loading {
  z-index: 9999;
}
</style> 