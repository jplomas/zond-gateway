// The ways a send can be signed. Ledger is not offered until it can sign.
export const SIGNERS = ['airgap', 'paste', 'file'] as const
export type Signer = (typeof SIGNERS)[number]

export const isSigner = (value: unknown): value is Signer => SIGNERS.includes(value as Signer)
