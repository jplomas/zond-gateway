import { scrypt } from '@noble/hashes/scrypt.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

// The app password is a screen lock. It hides the address book and history
// from someone using this computer; it encrypts nothing, and no key material
// depends on it (seeds are never stored). The verifier is still kept as a slow,
// salted hash so that the password itself is not cheap to recover from disk.

interface PasswordState {
  /** 2 = scrypt verifier. Absent on records written before the upgrade. */
  v?: number
  hash: string
  salt: string
  n?: number
  r?: number
  p?: number
  /** Consecutive failed unlock attempts. Persisted. */
  attempts: number
  /** No unlock attempt is accepted before this time (ms). Persisted. */
  retryAfter: number
}

const PASSWORD_STORAGE_KEY = 'qrl-password-state'
const KDF = { n: 2 ** 15, r: 8, p: 1, dkLen: 32 }
const FREE_ATTEMPTS = 3
const BASE_LOCKOUT_S = 30
const MAX_LOCKOUT_S = 3600

const text = (value: string) => new TextEncoder().encode(value)

function verifier(password: string, state: Pick<PasswordState, 'v' | 'salt' | 'n' | 'r' | 'p'>): string {
  if (state.v === 2) {
    const n = state.n === KDF.n ? state.n : KDF.n
    return bytesToHex(scrypt(text(password), hexToBytes(state.salt), { N: n, r: KDF.r, p: KDF.p, dkLen: KDF.dkLen }))
  }
  // Records from before the upgrade: one SHA-256 round. Replaced by a scrypt
  // verifier the first time the password is entered correctly.
  return bytesToHex(sha256(text(password + state.salt)))
}

function sameHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

function newState(password: string): PasswordState {
  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)))
  const base = { v: 2, salt, n: KDF.n, r: KDF.r, p: KDF.p }
  return { ...base, hash: verifier(password, base), attempts: 0, retryAfter: 0 }
}

/** Seconds to wait after `attempts` consecutive failures: 30, 60, 120 ... 3600. */
export function lockoutSeconds(attempts: number): number {
  if (attempts < FREE_ATTEMPTS) return 0
  return Math.min(BASE_LOCKOUT_S * 2 ** Math.min(attempts - FREE_ATTEMPTS, 10), MAX_LOCKOUT_S)
}

function parseState(saved: string | null): PasswordState | null {
  if (!saved) return null
  const parsed = JSON.parse(saved)
  if (!parsed || typeof parsed.hash !== 'string' || typeof parsed.salt !== 'string' || !parsed.hash) return null
  const attempts = Number.isSafeInteger(parsed.attempts) && parsed.attempts > 0 ? parsed.attempts : 0
  // Older records kept the lock in `lockedUntil`; a pending timed lockout there
  // is carried over. The session lock itself is never read from disk.
  const legacyUntil = typeof parsed.lockedUntil === 'number' && parsed.lockedUntil < Number.MAX_SAFE_INTEGER ? parsed.lockedUntil : 0
  const retryAfter = Number.isSafeInteger(parsed.retryAfter) ? parsed.retryAfter : legacyUntil
  return {
    ...(parsed.v === 2 ? { v: 2, n: parsed.n, r: parsed.r, p: parsed.p } : {}),
    hash: parsed.hash,
    salt: parsed.salt,
    attempts,
    // A stored time far in the future (a changed clock) cannot lock the user out for good.
    retryAfter: Math.min(retryAfter, Date.now() + MAX_LOCKOUT_S * 1000),
  }
}

export const usePasswordStore = defineStore('password', () => {
  const passwordState = ref<PasswordState | null>(null)
  // Whether this session has been unlocked. Held in memory only: a restart, or
  // an edit to local storage, always starts locked.
  const unlocked = ref(false)

  const hasPassword = computed(() => Boolean(passwordState.value?.hash))
  const isLocked = computed(() => hasPassword.value && !unlocked.value)
  /** Time (ms) before which no attempt is accepted; 0 when attempts are open. */
  const retryAfter = computed(() => passwordState.value?.retryAfter ?? 0)

  const savePasswordState = () => {
    if (passwordState.value) {
      localStorage.setItem(PASSWORD_STORAGE_KEY, JSON.stringify(passwordState.value))
    } else {
      localStorage.removeItem(PASSWORD_STORAGE_KEY)
    }
  }

  const loadPasswordState = () => {
    try {
      passwordState.value = parseState(localStorage.getItem(PASSWORD_STORAGE_KEY))
    } catch (e) {
      console.error('Failed to load password state:', e)
      passwordState.value = null
    }
  }

  const remainingSeconds = () => Math.max(0, Math.ceil((retryAfter.value - Date.now()) / 1000))

  const setPassword = (password: string) => {
    passwordState.value = newState(password)
    unlocked.value = true
    savePasswordState()
  }

  /** Checks a password without touching the lock or the attempt counter. */
  const validatePassword = (password: string): boolean => {
    const state = passwordState.value
    if (!state) return false
    return sameHex(verifier(password, state), state.hash)
  }

  const clearPassword = () => {
    passwordState.value = null
    unlocked.value = false
    localStorage.removeItem(PASSWORD_STORAGE_KEY)
  }

  const lockWallet = () => {
    unlocked.value = false
  }

  /**
   * One unlock attempt. Refused outright during a lockout. Every failure is
   * counted and saved before returning, so restarting does not reset it.
   */
  const unlockWallet = (password: string): boolean => {
    const state = passwordState.value
    if (!state || remainingSeconds() > 0) return false
    if (validatePassword(password)) {
      // Upgrade an old verifier now that the password is known.
      passwordState.value = state.v === 2 ? { ...state, attempts: 0, retryAfter: 0 } : newState(password)
      unlocked.value = true
      savePasswordState()
      return true
    }
    const attempts = state.attempts + 1
    passwordState.value = { ...state, attempts, retryAfter: Date.now() + lockoutSeconds(attempts) * 1000 }
    savePasswordState()
    return false
  }

  loadPasswordState()

  return {
    passwordState,
    isLocked,
    hasPassword,
    retryAfter,
    remainingSeconds,
    setPassword,
    validatePassword,
    clearPassword,
    loadPasswordState,
    lockWallet,
    unlockWallet,
  }
})
