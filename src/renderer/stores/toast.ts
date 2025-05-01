import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface ToastMessage {
  message: string
  type: 'error' | 'success' | 'info' | 'warning'
  id: number
}

export const useToastStore = defineStore('toast', () => {
  const messages = ref<ToastMessage[]>([])
  let nextId = 0

  const showToast = (message: string, type: ToastMessage['type'] = 'info') => {
    const id = nextId++
    messages.value.push({ message, type, id })

    // Auto-remove after 5 seconds
    setTimeout(() => {
      removeToast(id)
    }, 5000)

    return id
  }

  const removeToast = (id: number) => {
    const index = messages.value.findIndex(m => m.id === id)
    if (index !== -1) {
      messages.value.splice(index, 1)
    }
  }

  return {
    messages,
    showToast,
    removeToast,
  }
})
