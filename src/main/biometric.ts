import { safeStorage, systemPreferences, app } from 'electron'
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import type { BiometricResult, BiometricStatus, BiometricUnlockResult } from 'shared/bridge'
import { handle } from './security'

// Touch ID unlock for the app password (a screen lock: no key material depends
// on it). The password is held under the OS keychain via safeStorage and is
// released to the application's own page after a Touch ID prompt. The prompt
// is a check made by this process, not a condition the keychain enforces.

const STORAGE_FILE = 'zond-biometric.enc'
// The prompt text is fixed here. The page cannot choose what the user is told.
const ENABLE_REASON = 'enable Touch ID unlock for Zond Gateway'
const UNLOCK_REASON = 'unlock Zond Gateway'
const MAX_PASSWORD_LENGTH = 1024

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

const failure = (err: unknown, fallback: string) =>
  ({ success: false, error: err instanceof Error ? err.message : fallback }) as const

export function clearBiometricCredential(): BiometricResult {
  try {
    if (hasStoredCredential()) unlinkSync(storagePath())
    return { success: true }
  } catch (err) {
    return failure(err, 'Failed to clear credential')
  }
}

export function registerBiometricHandlers(): void {
  handle('biometric-available', (): BiometricStatus => {
    const supported = canPromptTouchID() && safeStorage.isEncryptionAvailable()
    const hasCredential = hasStoredCredential()
    return { available: supported && hasCredential, supported, hasCredential }
  })

  handle('biometric-setup', async (payload: { password?: unknown }): Promise<BiometricResult> => {
    if (!canPromptTouchID()) {
      return { success: false, error: 'Touch ID is not available on this device' }
    }
    if (!safeStorage.isEncryptionAvailable()) {
      return { success: false, error: 'OS keychain encryption is not available' }
    }
    const password = payload?.password
    if (typeof password !== 'string' || password.length === 0 || password.length > MAX_PASSWORD_LENGTH) {
      return { success: false, error: 'Password is required' }
    }
    try {
      await systemPreferences.promptTouchID(ENABLE_REASON)
    } catch (err) {
      return failure(err, 'Touch ID prompt cancelled')
    }
    try {
      writeFileSync(storagePath(), safeStorage.encryptString(password), { mode: 0o600 })
      return { success: true }
    } catch (err) {
      return failure(err, 'Failed to persist credential')
    }
  })

  handle('biometric-unlock', async (): Promise<BiometricUnlockResult> => {
    if (!canPromptTouchID()) {
      return { success: false, error: 'Touch ID is not available on this device' }
    }
    if (!hasStoredCredential()) {
      return { success: false, error: 'No biometric credential is stored' }
    }
    try {
      await systemPreferences.promptTouchID(UNLOCK_REASON)
    } catch (err) {
      return failure(err, 'Touch ID prompt cancelled')
    }
    try {
      return { success: true, password: safeStorage.decryptString(readFileSync(storagePath())) }
    } catch (err) {
      return failure(err, 'Failed to read credential')
    }
  })

  handle('biometric-clear', () => clearBiometricCredential())
}
