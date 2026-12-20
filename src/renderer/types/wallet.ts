import type { AssetKind } from '@/helpers/contracts'
import type { Signer } from '@/helpers/signers'

// Persisted, NEVER contains a seed, mnemonic, or signing key.
// The app is an address book and signing gateway — secrets enter memory only at sign time.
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
  // How this wallet last signed. Absent until its first use, when the default
  // signer from Settings applies. Names a method only; never a secret.
  assets?: Array<{ chain: string; kind: AssetKind; contract: string }>
  lastSigner?: Signer
}

// Transient material returned by createWallet / importFrom*. Shown once in the UI
// for backup, then discarded — never persisted.
export interface WalletSecrets {
  address: string
  hexSeed: string
  mnemonic: string
}
