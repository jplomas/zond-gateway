import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import '@fontsource-variable/source-sans-3/wght.css'
import '@fontsource-variable/source-sans-3/wght-italic.css'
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

window.__router__ = router

const ipc = window.electron?.ipcRenderer
if (ipc) {
  ipc.on('theme-toggle', () => {
    const themeStore = useThemeStore()
    themeStore.toggleTheme()
  })

  ipc.on('route-change', (_event: IpcRendererEvent, data: { name: string }) => {
    if (data?.name) {
      router.push({ name: data.name }).catch(err => {
        console.error('Failed to push route:', err)
      })
    }
  })
}

app.mount('#app')
