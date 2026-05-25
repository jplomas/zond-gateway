// Helpers for transient, in-memory signing. Secrets must never be persisted.

import { MLDSA87, newWalletFromExtendedSeed } from '@theqrl/wallet.js'

type WalletInstance = ReturnType<typeof MLDSA87.newWallet>

function stripHexPrefix(s: string): string {
  return s.startsWith('0x') || s.startsWith('0X') ? s.slice(2) : s
}

function normalizeMnemonic(input: string): string {
  return input
    .replace(/[^a-zA-Z\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
}

// Try hex seed first (102 hex chars), then mnemonic.
export function walletFromSecret(input: string): WalletInstance {
  const trimmed = input.trim()
  const stripped = stripHexPrefix(trimmed).replace(/\s+/g, '').toLowerCase()
  if (/^[0-9a-f]{102}$/.test(stripped)) {
    return newWalletFromExtendedSeed(stripped)
  }
  const mnemonic = normalizeMnemonic(trimmed)
  if (!mnemonic) throw new Error('Empty secret')
  return MLDSA87.newWalletFromMnemonic(mnemonic)
}

export function hexSeedFromSecret(input: string): string {
  return walletFromSecret(input).getHexExtendedSeed()
}
