// Persisted, NEVER contains a seed, mnemonic, or signing key.
// The desktop wallet is broadcast-only — secrets enter memory only at sign time.
export interface WalletItem {
  id: string
  name: string
  address: string
  shortAddress?: string
  balance: number
  createdAt?: number
  lastBalanceUpdate?: number
}

// Transient material returned by createWallet / importFrom*. Shown once in the UI
// for backup, then discarded — never persisted.
export interface WalletSecrets {
  address: string
  hexSeed: string
  mnemonic: string
}
