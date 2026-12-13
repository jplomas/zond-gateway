import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import '@fontsource-variable/source-sans-3/wght.css'
import '@fontsource-variable/source-sans-3/wght-italic.css'
import './globals.css'
import { useThemeStore } from './stores/theme'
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

window.__router__ = router

window.zond?.onThemeToggle(() => {
  useThemeStore().toggleTheme()
})

// Menu shortcuts. Only known route names are accepted.
window.zond?.onRouteChange(name => {
  if (!router.hasRoute(name)) return
  router.push({ name }).catch(err => {
    console.error('Failed to push route:', err)
  })
})

app.mount('#app')
