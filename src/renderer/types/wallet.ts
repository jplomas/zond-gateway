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
  // true = watch-only ("tracked"): no signing key was proven when it was added.
  // Absent/false = owned ("imported"): created here or added with a seed/mnemonic.
  // Legacy entries saved before this flag are treated as owned.
  watchOnly?: boolean
}

// Transient material returned by createWallet / importFrom*. Shown once in the UI
// for backup, then discarded — never persisted.
export interface WalletSecrets {
  address: string
  hexSeed: string
  mnemonic: string
}
