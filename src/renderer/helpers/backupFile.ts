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
import { toQAddress } from './address.ts'
import { isSigner } from './signers.ts'
import { TESTNET, normalizeChainId, validateCustomNetwork } from './network-config.ts'

const KDF_PARAMS = { N: 262144, r: 8, p: 1, dkLen: 32 } as const
const SALT_BYTES = 32
const IV_BYTES = 16
const MAC_BYTES = 32

// A backup file is untrusted input: it may come from anyone. These bounds are
// checked before any work is done with values the file supplies.
const MIN_KDF_N = 2 ** 14
const MAX_KDF_N = 2 ** 18
export const MAX_BACKUP_FILE_BYTES = 16 * 1024 * 1024
const MAX_CIPHERTEXT_HEX = 2 * 8 * 1024 * 1024
const MAX_WALLETS = 5000
const MAX_TRANSACTIONS = 500

// A file-format identifier, kept from when the application was called Zond
// Wallet so that existing backups still restore.
export const BACKUP_TYPE = 'zond-wallet-backup'
export const BACKUP_VERSION = 1

// localStorage keys the backup covers. Authoritative list — restore wipes
// each one before writing, so adding a key here also affects restore.
export const BACKUP_KEYS = [
  'qrl-wallets',
  'qrl-settings',
  'qrl-network-settings',
  'qrl-transactions',
  'qrl-wallet-theme',
] as const
// The app password is deliberately not part of a backup: a file must not be
// able to replace the password on the machine it is restored to, and the
// verifier has no business leaving this one.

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

function fromHex(hex: unknown, label: string, bytes?: number, maxChars = 128): Uint8Array {
  if (typeof hex !== 'string' || hex.length > maxChars || hex.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(hex) ||
    (bytes !== undefined && hex.length !== bytes * 2)) {
    throw new Error(`Backup file is malformed (${label})`)
  }
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return out
}

function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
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
  if (!file || typeof file !== 'object' || file.type !== BACKUP_TYPE) throw new Error('Not a Zond Gateway backup')
  if (file.version !== BACKUP_VERSION) {
    throw new Error(`Unsupported backup version: ${file.version}`)
  }
  if (file.Crypto?.kdf !== 'scrypt') throw new Error('Only scrypt KDF is supported')
  if (file.Crypto.cipher !== 'aes-128-ctr') {
    throw new Error('Only AES-128-CTR is supported')
  }
  const params = file.Crypto.kdfparams
  // Parameters outside these bounds are refused before scrypt runs: they
  // would either stall the application or weaken the integrity check.
  if (!params || !Number.isSafeInteger(params.n) || params.n < MIN_KDF_N || params.n > MAX_KDF_N ||
    (params.n & (params.n - 1)) !== 0 || params.r !== KDF_PARAMS.r || params.p !== KDF_PARAMS.p ||
    params.dklen !== KDF_PARAMS.dkLen) {
    throw new Error('Backup file uses unsupported key-derivation parameters')
  }
  const salt = fromHex(params.salt, 'salt', SALT_BYTES)
  const iv = fromHex(file.Crypto.cipherparams?.iv, 'iv', IV_BYTES)
  const ciphertext = fromHex(file.Crypto.ciphertext, 'ciphertext', undefined, MAX_CIPHERTEXT_HEX)
  const expectedMac = fromHex(file.Crypto.mac, 'mac', MAC_BYTES)

  const key = scrypt(new TextEncoder().encode(password), salt, {
    N: params.n,
    r: params.r,
    p: params.p,
    dkLen: params.dklen,
  })
  const derivedKey = key.slice(0, 16)
  const macPrefix = key.slice(16, 32)
  if (!equalBytes(keccak_256(concat(macPrefix, ciphertext)), expectedMac)) {
    throw new Error('Incorrect password')
  }
  const aesCtr = new aesjs.ModeOfOperation.ctr(derivedKey, new aesjs.Counter(iv))
  const plaintext = aesCtr.decrypt(ciphertext)
  let payload: BackupPayload
  try {
    payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plaintext)) as BackupPayload
  } catch {
    throw new Error('Backup payload is malformed')
  }
  if (!payload || typeof payload !== 'object' || !payload.data || typeof payload.data !== 'object') {
    throw new Error('Backup payload is malformed')
  }
  return { ...payload, data: validateBackupData(payload.data) }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const shortText = (value: unknown, max: number) => typeof value === 'string' && value.length <= max
const fail = (what: string): never => { throw new Error(`Backup contains invalid ${what}`) }

function checkedWallets(raw: string): string {
  const list: unknown = JSON.parse(raw)
  if (!Array.isArray(list) || list.length > MAX_WALLETS) return fail('wallets')
  const seen = new Set<string>()
  const seenIds = new Set<string>()
  return JSON.stringify(list.map(item => {
    if (!isRecord(item) || !shortText(item.id, 64) || !shortText(item.name, 200) || typeof item.address !== 'string') return fail('wallets')
    // Wallets are looked up by ID: two entries sharing one would shadow each other.
    if (seenIds.has(item.id as string)) return fail('wallets (duplicate ID)')
    seenIds.add(item.id as string)
    const address = toQAddress(item.address)
    if (seen.has(address)) return fail('wallets (duplicate address)')
    seen.add(address)
    if (item.assets !== undefined && !Array.isArray(item.assets)) return fail('wallet assets')
    const assets = item.assets?.map((entry: unknown) => {
      if (!isRecord(entry) || typeof entry.contract !== 'string' ||
          (entry.kind !== 'QRC-20' && entry.kind !== 'QRC-721')) return fail('wallet assets')
      return { chain: normalizeChainId(entry.chain), kind: entry.kind, contract: toQAddress(entry.contract) }
    })
    return {
      id: item.id,
      ...(assets ? { assets } : {}),
      name: item.name,
      address,
      shortAddress: `${address.slice(0, 6)}...${address.slice(-6)}`,
      balance: typeof item.balance === 'number' && Number.isFinite(item.balance) && item.balance >= 0 ? item.balance : 0,
      createdAt: Number.isSafeInteger(item.createdAt) ? item.createdAt : Date.now(),
      lastBalanceUpdate: 0,
      watchOnly: item.watchOnly === true,
      ...(isSigner(item.lastSigner) ? { lastSigner: item.lastSigner } : {}),
    }
  }))
}

function checkedTransactions(raw: string): string {
  const list: unknown = JSON.parse(raw)
  if (!Array.isArray(list) || list.length > MAX_TRANSACTIONS) return fail('transactions')
  return JSON.stringify(list.map(item => {
    if (!isRecord(item) || typeof item.hash !== 'string' || !/^0x[0-9a-f]{64,128}$/.test(item.hash) ||
      typeof item.from !== 'string' || typeof item.to !== 'string' || !shortText(item.amount, 80) ||
      !['pending', 'confirmed', 'failed'].includes(item.status as string) || !Number.isSafeInteger(item.timestamp)) return fail('transactions')
    const chainId = typeof item.chainId === 'string' && /^0x[0-9a-f]{1,16}$/.test(item.chainId) ? item.chainId
      : Number.isSafeInteger(item.chainId) ? item.chainId : undefined
    return {
      hash: item.hash,
      from: toQAddress(item.from),
      to: item.to === '' ? '' : toQAddress(item.to),
      amount: item.amount,
      ...(isRecord(item.asset) && shortText(item.asset.description, 512) && typeof item.asset.destination === 'string'
        ? { asset: { description: item.asset.description, destination: toQAddress(item.asset.destination) } } : {}),
      status: item.status,
      timestamp: item.timestamp,
      ...(chainId !== undefined ? { chainId } : {}),
      ...(shortText(item.blockNumber, 20) ? { blockNumber: item.blockNumber } : {}),
    }
  }))
}

function checkedNetwork(raw: string): string {
  const settings: unknown = JSON.parse(raw)
  if (!isRecord(settings)) return fail('network settings')
  const isDebugMode = settings.isDebugMode === true
  const result = (type: 'testnet' | 'custom', endpoint: string, chainId: string) =>
    JSON.stringify({ type, endpoint, chainId, isDebugMode, lastNetworkCheck: 0 })
  // The result is what the network store would hold after loading the same
  // settings directly, so a restore never selects a network the store would not.
  // A saved Mainnet choice has no network: custom, with nothing configured.
  if (settings.type === 'mainnet') return result('custom', '', '')
  // Each custom field may be empty (an unfinished draft, which leaves a custom
  // network unconfigured) but is never kept malformed.
  const field = (value: unknown): string => {
    if (value === undefined || value === null) return ''
    return typeof value === 'string' && value.length <= 2048 ? value.trim() : fail('network settings')
  }
  const endpoint = field(settings.endpoint)
  const chainId = field(settings.chainId)
  return result(
    // Only an explicit custom choice selects the custom network; anything else is Testnet.
    settings.type === 'custom' ? 'custom' : 'testnet',
    endpoint && validateCustomNetwork(endpoint, '1').endpoint,
    chainId && normalizeChainId(chainId)
  )
}

function checkedSettings(raw: string): string {
  const settings: unknown = JSON.parse(raw)
  if (!isRecord(settings) || raw.length > 10_000) return fail('settings')
  // Flat booleans, numbers and short strings only. Touch ID is never carried
  // over: the stored credential does not move between machines.
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(settings)) {
    if (key.length > 64 || key === 'biometricEnabled') continue
    if (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)) || shortText(value, 200)) out[key] = value
  }
  return JSON.stringify(out)
}

const CHECKS: Record<BackupKey, (raw: string) => string> = {
  'qrl-wallets': checkedWallets,
  'qrl-settings': checkedSettings,
  'qrl-network-settings': checkedNetwork,
  'qrl-transactions': checkedTransactions,
  'qrl-wallet-theme': raw => (['light', 'dark', 'system'].includes(raw) ? raw : fail('theme')),
}

/**
 * Checks every value in a decrypted backup against the shape the application
 * writes. Anything unexpected rejects the whole backup; unknown keys are
 * dropped. Returns the normalised values that are safe to store.
 */
export function validateBackupData(data: unknown): BackupPayload['data'] {
  if (!isRecord(data)) throw new Error('Backup payload is malformed')
  const out: BackupPayload['data'] = {}
  for (const key of BACKUP_KEYS) {
    const raw = data[key]
    if (raw === undefined) continue
    if (typeof raw !== 'string') return fail(key)
    try {
      out[key] = CHECKS[key](raw)
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('Backup')) throw err
      // Parser errors can contain decrypted input. Keep only the failing key.
      return fail(`data (${key})`)
    }
  }
  return out
}

/** Summary of a validated backup, shown before it replaces anything. */
export function describeBackup(data: BackupPayload['data']): { wallets: number; transactions: number; endpoint: string } {
  const network = data['qrl-network-settings'] ? JSON.parse(data['qrl-network-settings']) : null
  return {
    wallets: data['qrl-wallets'] ? JSON.parse(data['qrl-wallets']).length : 0,
    transactions: data['qrl-transactions'] ? JSON.parse(data['qrl-transactions']).length : 0,
    // The endpoint the wallet will use after the restore.
    // A custom network missing either field is not configured: no endpoint.
    endpoint: network?.type === 'custom' ? (network.endpoint && network.chainId ? network.endpoint : '') : TESTNET.endpoint,
  }
}

export function applyBackup(payload: BackupPayload): void {
  const data = validateBackupData(payload.data)
  for (const key of BACKUP_KEYS) {
    localStorage.removeItem(key)
  }
  for (const key of BACKUP_KEYS) {
    const value = data[key]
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
  return `zond-gateway-backup-${stamp}.json`
}
