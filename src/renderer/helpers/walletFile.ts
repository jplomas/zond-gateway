// zond-stack-compatible encrypted wallet file (web3 v3 keystore layout adapted
// for QRL hex-seed payloads). Encrypts the 51-byte extended seed with AES-128-CTR;
// scrypt(N=262144, r=8, p=1, dkLen=32) derives the key; keccak256 MAC binds it.
//
// This file is the only on-disk representation of the secret. The app itself
// never writes the seed; the user downloads the encrypted file and re-imports it
// (or uses paste / Ledger / airgapped) when they need to sign.

import { scrypt } from '@noble/hashes/scrypt.js'
import { keccak_256 } from '@noble/hashes/sha3.js'
import aesjs from 'aes-js'

const KDF_PARAMS = { N: 262144, r: 8, p: 1, dkLen: 32 } as const
const SALT_BYTES = 32
const IV_BYTES = 16

export interface EncryptedWalletFile {
  address: null
  id: string
  version: 3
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

export function encryptWalletFile(hexSeed: string, password: string): EncryptedWalletFile {
  if (!password) throw new Error('Password is required')
  const seed = fromHex(hexSeed)
  const salt = randomBytes(SALT_BYTES)
  const key = scrypt(new TextEncoder().encode(password), salt, KDF_PARAMS)
  const iv = randomBytes(IV_BYTES)
  const derivedKey = key.slice(0, 16)
  const macPrefix = key.slice(16, 32)
  const aesCtr = new aesjs.ModeOfOperation.ctr(derivedKey, new aesjs.Counter(iv))
  const ciphertext = aesCtr.encrypt(seed)
  const mac = keccak_256(concat(macPrefix, ciphertext))

  return {
    address: null,
    id: toHex(randomBytes(16)),
    version: 3,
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

export function decryptWalletFile(file: EncryptedWalletFile, password: string): string {
  if (file?.Crypto?.kdf !== 'scrypt') throw new Error('Only scrypt KDF is supported')
  if (file.Crypto.cipher !== 'aes-128-ctr') throw new Error('Only AES-128-CTR is supported')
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
    throw new Error('Incorrect password (MAC mismatch)')
  }
  const aesCtr = new aesjs.ModeOfOperation.ctr(derivedKey, new aesjs.Counter(iv))
  const seed = aesCtr.decrypt(ciphertext)
  return toHex(seed)
}

export function downloadWalletFile(file: EncryptedWalletFile, suggestedName: string): void {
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
