import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { waitForQRLLIB } from './utils/qrllib'
import './globals.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Initialize QRLLIB and mount the app when ready
async function startup() {
  waitForQRLLIB(() => {
    console.log('QRLLIB initialized successfully, mounting app...')
    app.mount('#app')
    // Hide loading indicator and show app content
    const loadingElement = document.getElementById('loading')
    const loadedElement = document.getElementById('loaded')
    if (loadingElement) loadingElement.style.display = 'none'
    if (loadedElement) loadedElement.style.display = 'block'
  })
}

startup().catch(error => {
  console.error('Failed to initialize app:', error)
  const loadingElement = document.getElementById('loading')
  if (loadingElement) {
    loadingElement.innerHTML = `
      <div class="text-center p-8">
        <div class="text-red-500 text-xl font-semibold mb-4">Failed to initialize QRL Wallet</div>
        <p class="text-text-secondary mb-4">${error.message}</p>
        <p class="text-text-secondary text-sm mb-6">Please check the console for more details.</p>
        <button 
          onclick="window.location.reload()" 
          class="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          Retry
        </button>
      </div>
    `
  }
})
