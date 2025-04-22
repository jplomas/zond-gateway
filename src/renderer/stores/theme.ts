import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export const useThemeStore = defineStore('theme', () => {
  // Theme state
  const theme = ref<'light' | 'dark' | 'system'>('system')

  // Function to set the theme
  function setTheme(newTheme: 'light' | 'dark' | 'system') {
    theme.value = newTheme
    applyTheme()
    // Save to localStorage for persistence
    localStorage.setItem('qrl-wallet-theme', newTheme)
  }

  // Function to apply the theme based on current state
  function applyTheme() {
    const root = document.documentElement

    if (theme.value === 'system') {
      // Check system preference
      const systemPrefersDark = window.matchMedia(
        '(prefers-color-scheme: dark)'
      ).matches
      if (systemPrefersDark) {
        root.classList.add('dark')
      } else {
        root.classList.remove('dark')
      }
    } else if (theme.value === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }

  // Initialize theme from localStorage or default to system
  function initTheme() {
    const savedTheme = localStorage.getItem('qrl-wallet-theme') as
      | 'light'
      | 'dark'
      | 'system'
      | null
    if (savedTheme) {
      theme.value = savedTheme
    }
    applyTheme()

    // Listen for system theme changes
    window
      .matchMedia('(prefers-color-scheme: dark)')
      .addEventListener('change', () => {
        if (theme.value === 'system') {
          applyTheme()
        }
      })
  }

  // Initialize theme on store creation
  initTheme()

  return {
    theme,
    setTheme,
    applyTheme,
  }
})
