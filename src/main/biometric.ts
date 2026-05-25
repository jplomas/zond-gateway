import { ipcMain, safeStorage, systemPreferences, app } from 'electron'
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

const STORAGE_FILE = 'zond-biometric.enc'

function storagePath(): string {
  return join(app.getPath('userData'), STORAGE_FILE)
}

function canPromptTouchID(): boolean {
  if (process.platform !== 'darwin') return false
  try {
    return systemPreferences.canPromptTouchID()
  } catch {
    return false
  }
}

function hasStoredCredential(): boolean {
  return existsSync(storagePath())
}

export function registerBiometricHandlers(): void {
  ipcMain.handle('biometric-available', () => {
    return {
      available: canPromptTouchID() && safeStorage.isEncryptionAvailable() && hasStoredCredential(),
      supported: canPromptTouchID() && safeStorage.isEncryptionAvailable(),
      hasCredential: hasStoredCredential(),
    }
  })

  ipcMain.handle('biometric-setup', async (_event, payload: { password: string; reason?: string }) => {
    if (!canPromptTouchID()) {
      return { success: false, error: 'Touch ID is not available on this device' }
    }
    if (!safeStorage.isEncryptionAvailable()) {
      return { success: false, error: 'OS keychain encryption is not available' }
    }
    if (typeof payload?.password !== 'string' || payload.password.length === 0) {
      return { success: false, error: 'Password is required' }
    }
    try {
      await systemPreferences.promptTouchID(payload.reason || 'Enable biometric unlock for Zond Wallet')
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Touch ID prompt cancelled',
      }
    }
    try {
      const encrypted = safeStorage.encryptString(payload.password)
      writeFileSync(storagePath(), encrypted, { mode: 0o600 })
      return { success: true }
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Failed to persist credential',
      }
    }
  })

  ipcMain.handle('biometric-unlock', async (_event, reason?: string) => {
    if (!canPromptTouchID()) {
      return { success: false, error: 'Touch ID is not available on this device' }
    }
    if (!hasStoredCredential()) {
      return { success: false, error: 'No biometric credential is stored' }
    }
    try {
      await systemPreferences.promptTouchID(reason || 'Unlock Zond Wallet')
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Touch ID prompt cancelled',
      }
    }
    try {
      const ciphertext = readFileSync(storagePath())
      const password = safeStorage.decryptString(ciphertext)
      return { success: true, password }
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Failed to read credential',
      }
    }
  })

  ipcMain.handle('biometric-clear', () => {
    try {
      if (hasStoredCredential()) unlinkSync(storagePath())
      return { success: true }
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Failed to clear credential',
      }
    }
  })
}
