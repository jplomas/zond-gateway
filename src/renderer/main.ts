import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { initializeQRLLIB } from './utils/qrllib'
import './globals.css'
import { useThemeStore } from './stores/theme'
import type { IpcRendererEvent } from 'electron'
import type { Router } from 'vue-router'

declare global {
  interface Window {
    __router__: Router
  }
}

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Expose router to window for keyboard shortcuts
window.__router__ = router

// Handle theme toggle from main process
window.electron.ipcRenderer.on('theme-toggle', () => {
  console.log('Theme toggle event received')
  const themeStore = useThemeStore()
  themeStore.toggleTheme()
})

// Handle route changes from main process
window.electron.ipcRenderer.on(
  'route-change',
  (event: IpcRendererEvent, data: { name: string }) => {
    console.log('Route change event received:', data)
    if (data?.name) {
      console.log('Pushing route:', data.name)
      router.push({ name: data.name }).catch(err => {
        console.error('Failed to push route:', err)
      })
    }
  }
)

// Initialize QRLLIB and mount the app when ready
async function startup() {
  try {
    await initializeQRLLIB()
    console.log('QRLLIB initialized successfully, mounting app...')
    app.mount('#app')
    // Hide loading indicator and show app content
    const loadingElement = document.getElementById('loading')
    const loadedElement = document.getElementById('loaded')
    if (loadingElement) loadingElement.style.display = 'none'
    if (loadedElement) loadedElement.style.display = 'block'
  } catch (error) {
    console.error('Failed to initialize QRLLIB:', error)
    // Show error message to user
    const appElement = document.getElementById('app')
    if (appElement) {
      appElement.innerHTML = `
        <div class="flex items-center justify-center min-h-screen bg-bg-primary text-text-primary">
          <div class="text-center p-8">
            <h1 class="text-2xl font-bold mb-4">Failed to Initialize</h1>
            <p class="mb-4">Failed to initialize QRLLIB. Please refresh the page.</p>
            <p class="text-sm text-text-secondary">Error: ${error instanceof Error ? error.message : 'Unknown error'}</p>
          </div>
        </div>
      `
    }
  }
}

startup()
