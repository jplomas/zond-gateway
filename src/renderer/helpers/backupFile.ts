// Encrypted backup of the wallet's localStorage state. Uses the same
// scrypt(N=262144) + AES-128-CTR + keccak256-MAC scheme as the per-wallet
// keystore file, but the plaintext is a JSON snapshot rather than a hex
// seed.
//
// Biometric credentials live in the OS keychain (not localStorage) and are
// intentionally not part of the backup — they don't move between machines.

import { scrypt } from '@noble/hashes/scrypt.js'
import { keccak_256 } from '@noble/hashes/sha3.js'
import aesjs from 'aes-js'

const KDF_PARAMS = { N: 262144, r: 8, p: 1, dkLen: 32 } as const
const SALT_BYTES = 32
const IV_BYTES = 16

export const BACKUP_TYPE = 'zond-wallet-backup'
export const BACKUP_VERSION = 1

// localStorage keys the backup covers. Authoritative list — restore wipes
// each one before writing, so adding a key here also affects restore.
export const BACKUP_KEYS = [
  'qrl-wallets',
  'qrl-settings',
  'qrl-network-settings',
  'qrl-transactions',
  'qrl-password-state',
  'qrl-wallet-theme',
] as const

export type BackupKey = (typeof BACKUP_KEYS)[number]

export interface BackupPayload {
  exportedAt: string
  appVersion: string
  data: Partial<Record<BackupKey, string>>
}

export interface EncryptedBackupFile {
  type: typeof BACKUP_TYPE
  version: typeof BACKUP_VERSION
  Crypto: {
    cipher: 'aes-128-ctr'
    cipherparams: { iv: string }
    ciphertext: string
    kdf: 'scrypt'
    kdfparams: {
      salt: string
      n: number
      r: number
      p: number
      dklen: number
    }
    mac: string
  }
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

function fromHex(hex: string): Uint8Array {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex
  if (clean.length % 2 !== 0) throw new Error('Invalid hex')
  const out = new Uint8Array(clean.length / 2)
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  }
  return out
}

function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n)
  crypto.getRandomValues(out)
  return out
}

function concat(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length)
  out.set(a, 0)
  out.set(b, a.length)
  return out
}

export function snapshotLocalStorage(): BackupPayload['data'] {
  const data: BackupPayload['data'] = {}
  for (const key of BACKUP_KEYS) {
    const value = localStorage.getItem(key)
    if (value !== null) data[key] = value
  }
  return data
}

export function encryptBackup(
  payload: BackupPayload,
  password: string
): EncryptedBackupFile {
  if (!password) throw new Error('Password is required')
  const plaintext = new TextEncoder().encode(JSON.stringify(payload))
  const salt = randomBytes(SALT_BYTES)
  const key = scrypt(new TextEncoder().encode(password), salt, KDF_PARAMS)
  const iv = randomBytes(IV_BYTES)
  const derivedKey = key.slice(0, 16)
  const macPrefix = key.slice(16, 32)
  const aesCtr = new aesjs.ModeOfOperation.ctr(derivedKey, new aesjs.Counter(iv))
  const ciphertext = aesCtr.encrypt(plaintext)
  const mac = keccak_256(concat(macPrefix, ciphertext))

  return {
    type: BACKUP_TYPE,
    version: BACKUP_VERSION,
    Crypto: {
      cipher: 'aes-128-ctr',
      cipherparams: { iv: toHex(iv) },
      ciphertext: toHex(ciphertext),
      kdf: 'scrypt',
      kdfparams: {
        salt: toHex(salt),
        n: KDF_PARAMS.N,
        r: KDF_PARAMS.r,
        p: KDF_PARAMS.p,
        dklen: KDF_PARAMS.dkLen,
      },
      mac: toHex(mac),
    },
  }
}

export function decryptBackup(
  file: EncryptedBackupFile,
  password: string
): BackupPayload {
  if (file?.type !== BACKUP_TYPE) throw new Error('Not a Zond wallet backup')
  if (file.version !== BACKUP_VERSION) {
    throw new Error(`Unsupported backup version: ${file.version}`)
  }
  if (file.Crypto?.kdf !== 'scrypt') throw new Error('Only scrypt KDF is supported')
  if (file.Crypto.cipher !== 'aes-128-ctr') {
    throw new Error('Only AES-128-CTR is supported')
  }
  const salt = fromHex(file.Crypto.kdfparams.salt)
  const iv = fromHex(file.Crypto.cipherparams.iv)
  const ciphertext = fromHex(file.Crypto.ciphertext)
  const expectedMac = fromHex(file.Crypto.mac)

  const key = scrypt(new TextEncoder().encode(password), salt, {
    N: file.Crypto.kdfparams.n,
    r: file.Crypto.kdfparams.r,
    p: file.Crypto.kdfparams.p,
    dkLen: file.Crypto.kdfparams.dklen,
  })
  const derivedKey = key.slice(0, 16)
  const macPrefix = key.slice(16, 32)
  const computedMac = keccak_256(concat(macPrefix, ciphertext))
  if (toHex(computedMac) !== toHex(expectedMac)) {
    throw new Error('Incorrect password')
  }
  const aesCtr = new aesjs.ModeOfOperation.ctr(derivedKey, new aesjs.Counter(iv))
  const plaintext = aesCtr.decrypt(ciphertext)
  const json = new TextDecoder().decode(plaintext)
  const payload = JSON.parse(json) as BackupPayload
  if (!payload || typeof payload !== 'object' || !payload.data) {
    throw new Error('Backup payload is malformed')
  }
  return payload
}

export function applyBackup(payload: BackupPayload): void {
  for (const key of BACKUP_KEYS) {
    localStorage.removeItem(key)
  }
  for (const key of BACKUP_KEYS) {
    const value = payload.data[key]
    if (typeof value === 'string') localStorage.setItem(key, value)
  }
}

export function downloadBackup(
  file: EncryptedBackupFile,
  suggestedName: string
): void {
  const blob = new Blob([JSON.stringify(file, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = suggestedName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function suggestedBackupName(): string {
  const d = new Date()
  const pad = (n: number) => n.toString().padStart(2, '0')
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  return `zond-wallet-backup-${stamp}.json`
}
