import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex } from '@noble/hashes/utils.js'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

interface PasswordState {
  hash: string
  salt: string
  attempts: number
  lockedUntil: number | null
}

const PASSWORD_STORAGE_KEY = 'qrl-password-state'
const MAX_ATTEMPTS = 3
const LOCKOUT_DURATION = 30 // seconds

// Generate a random salt
const generateSalt = (): string => {
  return Math.random().toString(36).substring(2, 15)
}

// Hash password with salt
const hashPassword = (password: string, salt: string): string => {
  console.log('Hashing password:', {
    password,
    salt,
    combined: password + salt,
  })

  const encoder = new TextEncoder()
  const data = encoder.encode(password + salt)
  const hash = sha256(data)
  const hexHash = bytesToHex(hash)

  console.log('Hash result:', {
    data: Array.from(data),
    hash: Array.from(hash),
    hexHash,
  })

  return hexHash
}

export const usePasswordStore = defineStore('password', () => {
  const passwordState = ref<PasswordState | null>(null)
  const currentPassword = ref<string | null>(null)
  const failedAttempts = ref(0)
  const isLocked = computed(() => {
    if (!passwordState.value) return false
    // If lockedUntil is null, wallet is unlocked
    if (passwordState.value.lockedUntil === null) return false
    // If lockedUntil is MAX_SAFE_INTEGER, wallet is locked but can be unlocked immediately
    if (passwordState.value.lockedUntil === Number.MAX_SAFE_INTEGER) return true
    // If lockedUntil is a timestamp, check if it's expired
    const now = Date.now()
    if (passwordState.value.lockedUntil <= now) {
      // Reset lock if expired
      passwordState.value.lockedUntil = null
      passwordState.value.attempts = 0
      savePasswordState()
      return false
    }
    return true
  })

  const hasPassword = computed(() => {
    if (!passwordState.value) return false
    return Boolean(passwordState.value.hash)
  })

  const remainingTime = computed(() => {
    if (!passwordState.value?.lockedUntil) return 0
    if (passwordState.value.lockedUntil === Number.MAX_SAFE_INTEGER) return 0
    const now = Date.now()
    const remaining = Math.max(
      0,
      Math.ceil((passwordState.value.lockedUntil - now) / 1000)
    )
    console.log('Remaining time calculation:', {
      lockedUntil: passwordState.value.lockedUntil,
      now,
      remaining,
    })
    return remaining
  })

  const loadPasswordState = () => {
    const saved = localStorage.getItem(PASSWORD_STORAGE_KEY)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        // Check if lock has expired
        if (
          typeof parsed.lockedUntil === 'number' &&
          parsed.lockedUntil <= Date.now()
        ) {
          // Reset lock if time has expired
          parsed.lockedUntil = null
          parsed.attempts = 0
        }
        // If a password is set and wallet is not locked, lock it by default on startup
        if (
          parsed.hash &&
          (parsed.lockedUntil === null ||
            typeof parsed.lockedUntil === 'undefined')
        ) {
          parsed.lockedUntil = Number.MAX_SAFE_INTEGER
        }
        passwordState.value = parsed
        savePasswordState()
      } catch (e) {
        console.error('Failed to load password state:', e)
        passwordState.value = null
      }
    } else {
      passwordState.value = null
    }
  }

  const savePasswordState = () => {
    if (passwordState.value) {
      localStorage.setItem(
        PASSWORD_STORAGE_KEY,
        JSON.stringify(passwordState.value)
      )
    } else {
      localStorage.removeItem(PASSWORD_STORAGE_KEY)
    }
  }

  const setPassword = (password: string) => {
    const salt = generateSalt()
    const hash = hashPassword(password, salt)
    passwordState.value = {
      hash,
      salt,
      attempts: 0,
      lockedUntil: null,
    }
    savePasswordState()
  }

  const validatePassword = (password: string): boolean => {
    console.log('Validating password:', {
      inputPassword: password,
      storedHash: passwordState.value?.hash,
      storedSalt: passwordState.value?.salt,
    })

    if (!passwordState.value) {
      console.log('No password state found')
      return false
    }

    const hash = hashPassword(password, passwordState.value.salt)
    console.log('Generated hash:', hash)
    console.log('Hash comparison:', {
      generated: hash,
      stored: passwordState.value.hash,
      match: hash === passwordState.value.hash,
    })

    return hash === passwordState.value.hash
  }

  const clearPassword = () => {
    passwordState.value = null
    localStorage.removeItem(PASSWORD_STORAGE_KEY)
  }

  const lockWallet = () => {
    if (passwordState.value) {
      console.log('Locking wallet')
      // Set lockedUntil to a very large number to indicate locked state without a time delay
      passwordState.value.lockedUntil = Number.MAX_SAFE_INTEGER
      passwordState.value.attempts = 0 // Reset attempts when locking
      savePasswordState()
      // Force a state update
      passwordState.value = { ...passwordState.value }
    }
  }

  const unlockWallet = (password: string): boolean => {
    if (!passwordState.value) {
      console.log('No password state found')
      return false
    }

    // If locked with MAX_SAFE_INTEGER, allow immediate unlock attempt
    if (passwordState.value.lockedUntil === Number.MAX_SAFE_INTEGER) {
      console.log('Wallet is locked but can be unlocked immediately')
      // Validate password
      const isValid = validatePassword(password)
      console.log('Password validation result:', isValid)

      if (isValid) {
        console.log('Password correct, unlocking wallet')
        // Reset attempts and lock state
        passwordState.value.attempts = 0
        passwordState.value.lockedUntil = null
        // Store the password temporarily
        currentPassword.value = password
        savePasswordState()
        return true
      } else {
        console.log('Password incorrect')
        // Increment attempts
        passwordState.value.attempts++
        savePasswordState()
        return false
      }
    }

    // Check if wallet is locked
    if (isLocked.value) {
      console.log('Wallet is locked')
      return false
    }

    // Validate password
    const isValid = validatePassword(password)
    console.log('Password validation result:', isValid)

    if (isValid) {
      console.log('Password correct, unlocking wallet')
      // Reset attempts and lock state
      passwordState.value.attempts = 0
      passwordState.value.lockedUntil = null
      // Store the password temporarily
      currentPassword.value = password
      savePasswordState()
      return true
    } else {
      console.log('Password incorrect')
      // Increment attempts
      passwordState.value.attempts++
      savePasswordState()
      return false
    }
  }

  const handleFailedAttempt = (lockoutTime: number) => {
    if (!passwordState.value) return

    passwordState.value.lockedUntil = Date.now() + lockoutTime * 1000
    passwordState.value.attempts = failedAttempts.value
    // Force state update
    passwordState.value = { ...passwordState.value }
  }

  // Load state on initialization
  loadPasswordState()

  return {
    passwordState,
    isLocked,
    hasPassword,
    remainingTime,
    setPassword,
    validatePassword,
    clearPassword,
    loadPasswordState,
    lockWallet,
    unlockWallet,
    handleFailedAttempt,
  }
})
