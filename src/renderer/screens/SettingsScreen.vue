<template>
  <div class="max-w-2xl mx-auto">
    <div class="bg-card-bg rounded-xl p-6 border border-border-color">
      <h2 class="text-xl font-semibold text-text-primary mb-6">Settings</h2>
      
      <div class="space-y-4">
        <!-- Appearance Settings -->
        <div class="mb-8">
          <h2 class="text-xl font-semibold mb-4">Appearance</h2>
          
          <!-- Colored Wallet Identifiers -->
          <div class="bg-bg-secondary rounded-lg p-4 flex items-center justify-between border border-border-color mb-4">
            <div class="flex items-center gap-4">
              <div class="p-2 bg-accent-color rounded-lg">
                <Palette class="w-5 h-5 text-button-primary-text" />
              </div>
              <div class="text-left">
                <div class="text-text-primary font-medium">Colored Wallet Identifiers</div>
                <div class="text-text-secondary text-sm">Show colored identifiers derived from wallet addresses</div>
              </div>
            </div>
            <div class="w-11 flex-shrink-0">
              <button
                @click="settingsStore.toggleColoredWalletIds"
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                :class="[
                  settingsStore.showColoredWalletIds 
                    ? 'bg-[var(--button-primary-bg)]' 
                    : 'bg-gray-200 dark:bg-gray-700'
                ]"
              >
                <span
                  class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
                  :class="[
                    settingsStore.showColoredWalletIds 
                      ? 'translate-x-6' 
                      : 'translate-x-1'
                  ]"
                />
              </button>
            </div>
          </div>
          
          <!-- QR Code Visibility -->
          <div class="bg-bg-secondary rounded-lg p-4 flex items-center justify-between border border-border-color mb-4">
            <div class="flex items-center gap-4">
              <div class="p-2 bg-accent-color rounded-lg">
                <QrCode class="w-5 h-5 text-button-primary-text" />
              </div>
              <div class="text-left">
                <div class="text-text-primary font-medium">Wallet QR Code</div>
                <div class="text-text-secondary text-sm">Show QR code in wallet details</div>
              </div>
            </div>
            <div class="w-11 flex-shrink-0">
              <button
                @click="settingsStore.toggleWalletQrCode"
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                :class="[
                  settingsStore.showWalletQrCode 
                    ? 'bg-[var(--button-primary-bg)]' 
                    : 'bg-gray-200 dark:bg-gray-700'
                ]"
              >
                <span
                  class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
                  :class="[
                    settingsStore.showWalletQrCode 
                      ? 'translate-x-6' 
                      : 'translate-x-1'
                  ]"
                />
              </button>
            </div>
          </div>
          
          <!-- Theme Toggle -->
          <div class="bg-bg-secondary rounded-lg p-4 flex items-center justify-between border border-border-color">
            <div class="flex items-center gap-4">
              <div class="p-2 bg-accent-color rounded-lg">
                <Palette class="w-5 h-5 text-button-primary-text" />
              </div>
              <div class="text-left">
                <div class="text-text-primary font-medium">Theme</div>
                <div class="text-text-secondary text-sm">Choose your preferred theme</div>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <div class="relative">
                <select 
                  v-model="selectedTheme" 
                  @change="handleThemeChange"
                  class="bg-input-bg text-input-text border border-input-border rounded-md px-3 py-1.5 text-sm appearance-none pr-10"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System</option>
                </select>
                <div class="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                  <ChevronDown class="w-4 h-4 text-text-secondary" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <button
          v-for="setting in settings"
          :key="setting.title"
          @click="handleSettingClick(setting.title)"
          class="w-full bg-bg-secondary rounded-lg p-4 flex items-center justify-between hover:bg-accent-secondary/10 transition-colors border border-border-color"
        >
          <div class="flex items-center gap-4">
            <div class="p-2 bg-accent-color rounded-lg">
              <component :is="setting.icon" class="w-5 h-5 text-button-primary-text" />
            </div>
            <div class="text-left">
              <div class="text-text-primary font-medium">{{ setting.title }}</div>
              <div class="text-text-secondary text-sm">{{ setting.description }}</div>
            </div>
          </div>
          <div class="text-accent-secondary">{{ setting.action }}</div>
        </button>
      </div>

      <!-- Version Info -->
      <div class="mt-8 pt-6 border-t border-border-color">
        <div class="text-text-secondary text-sm">
          Version: {{ appVersion }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { Key, Network, Lock, Download, Palette, ChevronDown, QrCode } from 'lucide-vue-next'
import { useThemeStore } from '@/stores/theme'
import { useSettingsStore } from '@/stores/settings'

interface SettingSection {
  icon: any
  title: string
  description: string
  action: string
}

const settings: SettingSection[] = [
  {
    icon: Key,
    title: 'Backup Wallet',
    description: 'Export your wallet seed phrase',
    action: 'Backup',
  },
  {
    icon: Network,
    title: 'Network Settings',
    description: 'Configure node connection',
    action: 'Configure',
  },
  {
    icon: Lock,
    title: 'Security',
    description: 'Set password and encryption',
    action: 'Manage',
  },
  {
    icon: Download,
    title: 'Updates',
    description: 'Check for wallet updates',
    action: 'Check',
  },
]

const selectedSetting = ref<string | null>(null)
const themeStore = useThemeStore()
const settingsStore = useSettingsStore()
const selectedTheme = ref<'light' | 'dark' | 'system'>(themeStore.theme)
const appVersion = ref('0.0.0')

onMounted(() => {
  // Initialize theme from store
  selectedTheme.value = themeStore.theme
  // Load settings
  settingsStore.loadSettings()
  fetchAppVersion()
})

// Watch for theme changes from other components
watch(() => themeStore.theme, (newTheme) => {
  selectedTheme.value = newTheme
})

const handleSettingClick = (title: string) => {
  selectedSetting.value = title
  // TODO: Implement actual settings functionality
  console.log('Selected setting:', title)
}

const handleThemeChange = () => {
  console.log('Theme changed to:', selectedTheme.value)
  themeStore.setTheme(selectedTheme.value)
}

const fetchAppVersion = async () => {
  appVersion.value = await window.App.getAppVersion()
}
</script>

<style>
/* Custom styling for select elements */
select {
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
}
</style> 