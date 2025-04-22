import { ipcRenderer } from 'electron'

/**
 * Get the application version from the main process
 * @returns Promise that resolves to the app version string
 */
export async function getAppVersion(): Promise<string> {
  try {
    // Request the version from the main process
    return await ipcRenderer.invoke('get-app-version')
  } catch (error) {
    console.error('Failed to get app version:', error)
    return '0.0.0' // Fallback version
  }
}
