// The reviewed transaction. One frozen object is built before the review
// dialog opens; everything the user is shown is derived from the fields that
// are signed, and the signer is checked against it at signing time.

import { newWalletFromExtendedSeed, toChecksumAddress } from '@theqrl/wallet.js'
import { signTransaction, TransactionFactory } from '@theqrl/web3-qrl-accounts'
import type { AssetTransfer } from './contracts.ts'
import { formatShorAsQrl } from './units.ts'

export type SendOperation = 'transfer' | 'call' | 'deploy'

export interface DraftInput {
  asset?: AssetTransfer | null
  operation: SendOperation
  from: string
  fromName: string
  to: string // '' for a deployment
  toName: string | null
  /** True when the recipient was typed without a checksum (all lowercase). */
  toUnchecksummed: boolean
  data: string
  valueShor: bigint
  chainId: string
  endpoint: string
  nonce: bigint
  baseFee: bigint
  tip: bigint
  gas: bigint
  maxFeePerGas: bigint
  /** Sender balance in nShor at review time. */
  balance: bigint
  /** The sender has an unmined transaction in local history on this chain. */
  hasPendingFromSender: boolean
}

export interface SendDraft {
  readonly asset?: Readonly<Pick<AssetTransfer, 'description' | 'destination'>>
  readonly operation: SendOperation
  readonly from: string
  readonly fromChecksum: string
  readonly fromName: string
  readonly to: string
  readonly toChecksum: string
  readonly toName: string | null
  readonly amountQrl: string
  readonly valueShor: bigint
  readonly chainId: string
  readonly endpoint: string
  readonly nonce: bigint
  readonly baseFee: bigint
  readonly tip: bigint
  readonly gas: bigint
  readonly maxFeePerGas: bigint
  readonly maxFeeShor: bigint
  readonly maxFeeQrl: string
  readonly txData: Readonly<Record<string, unknown>>
  /** Conditions the user must acknowledge before signing. */
  readonly warnings: readonly string[]
  /** Non-blocking notes. */
  readonly notices: readonly string[]
}

const ADDRESS = /^Q[0-9a-f]{128}$/
const UINT256_MAX = (1n << 256n) - 1n
const MIN_GAS = 21_000n
const MAX_DATA_HEX = 96_002

// A maximum fee at or above this is unusual on any QRL network and is never
// accepted silently (0.1 QRL).
export const HIGH_FEE_NSHOR = 100_000_000_000_000_000n

const hex = (n: bigint) => `0x${n.toString(16)}`
const checksum = (address: string) => (address ? toChecksumAddress(address) : '')

export function buildDraft(input: DraftInput): SendDraft {
  const { operation, from, to, data } = input
  if (!ADDRESS.test(from)) throw new Error('Expected a 64-byte QRL sender address')
  if (operation === 'deploy' ? to !== '' : !ADDRESS.test(to)) throw new Error('Expected a 64-byte QRL recipient address')
  if (operation === 'transfer' ? data !== '0x' : !/^0x([0-9a-f]{2})+$/.test(data)) throw new Error('Invalid contract data')
  if (data.length > MAX_DATA_HEX) throw new Error('Contract data exceeds 48,000 bytes')
  for (const [label, value] of [
    ['amount', input.valueShor], ['nonce', input.nonce], ['base fee', input.baseFee], ['priority fee', input.tip],
    ['gas limit', input.gas], ['maximum fee', input.maxFeePerGas], ['balance', input.balance],
  ] as const) {
    if (typeof value !== 'bigint' || value < 0n || value > UINT256_MAX) throw new Error(`Invalid ${label}`)
  }
  if (operation === 'transfer' && input.valueShor === 0n) throw new Error('Enter an amount greater than zero')
  if (input.gas < MIN_GAS) throw new Error('RPC endpoint returned a gas estimate below the minimum')
  if (input.maxFeePerGas < input.baseFee + input.tip) throw new Error('Maximum fee must cover the base fee plus priority fee')
  if (input.maxFeePerGas === 0n) throw new Error('Maximum fee must be greater than zero')

  const maxFeeShor = input.gas * input.maxFeePerGas
  if (input.valueShor + maxFeeShor > input.balance) {
    throw new Error(`Insufficient balance: the amount plus the maximum fee is ${formatShorAsQrl(input.valueShor + maxFeeShor)} QRL`)
  }

  const warnings: string[] = []
  const asset = input.asset
  if (asset) {
    if (operation !== 'call' || input.valueShor !== 0n || asset.sender !== from ||
        asset.contract !== to || asset.data !== data || asset.chain !== input.chainId || asset.endpoint !== input.endpoint)
      throw Error('Asset transfer does not match the transaction.')
    if (asset.unchecksummed) warnings.push('The asset recipient was entered without a checksum. Verify every group of the destination address.')
  }
  if (maxFeeShor >= HIGH_FEE_NSHOR) {
    warnings.push(`The maximum network fee is unusually high (${formatShorAsQrl(maxFeeShor)} QRL). The fee values come from the RPC endpoint.`)
  } else if (operation === 'transfer' && maxFeeShor > input.valueShor) {
    warnings.push('The maximum network fee is larger than the amount being sent.')
  }
  if (to && input.toUnchecksummed && !input.toName) {
    warnings.push('The recipient address was entered without a checksum and is not in your address book. A single wrong character cannot be detected. Compare every group.')
  }
  const notices: string[] = []
  if (input.hasPendingFromSender) {
    notices.push('This wallet has an unconfirmed transaction. The new one is queued after it and is mined only once the earlier one is.')
  }

  const txData = Object.freeze({
    type: '0x2',
    chainId: input.chainId,
    nonce: hex(input.nonce),
    to: to || null,
    data,
    value: hex(input.valueShor),
    gasLimit: hex(input.gas),
    maxPriorityFeePerGas: hex(input.tip),
    maxFeePerGas: hex(input.maxFeePerGas),
  })

  return Object.freeze({
    operation,
    from,
    ...(asset ? { asset: Object.freeze({ description: asset.description, destination: asset.destination }) } : {}),
    fromChecksum: checksum(from),
    fromName: input.fromName,
    to,
    toChecksum: checksum(to),
    toName: input.toName,
    // Derived from the signed value, never from the form.
    amountQrl: formatShorAsQrl(input.valueShor),
    valueShor: input.valueShor,
    chainId: input.chainId,
    endpoint: input.endpoint,
    nonce: input.nonce,
    baseFee: input.baseFee,
    tip: input.tip,
    gas: input.gas,
    maxFeePerGas: input.maxFeePerGas,
    maxFeeShor,
    maxFeeQrl: formatShorAsQrl(maxFeeShor),
    txData,
    warnings: Object.freeze(warnings),
    notices: Object.freeze(notices),
  })
}

const sameAddress = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

function decode(rawTransaction: string) {
  if (!/^0x02([0-9a-f]{2})+$/.test(rawTransaction)) throw new Error('Invalid signed transaction bytes')
  const bytes = new Uint8Array(rawTransaction.length / 2 - 1)
  for (let i = 0; i < bytes.length; i++) bytes[i] = Number.parseInt(rawTransaction.substr(2 + i * 2, 2), 16)
  return TransactionFactory.fromSerializedData(bytes)
}

/** The address a 51-byte extended seed controls, in canonical lowercase form. */
export function addressOfSeed(hexSeed: string): string {
  return newWalletFromExtendedSeed(hexSeed).getAddressStr().toLowerCase().replace(/^q/, 'Q')
}

/** Transaction hash (Keccak-512) computed locally from the signed bytes. */
export function txHashFromRaw(rawTransaction: string): string {
  return `0x${Array.from(decode(rawTransaction).hash(), b => b.toString(16).padStart(2, '0')).join('')}`
}

/**
 * Signs exactly the reviewed draft. Refuses unless the seed controls the
 * draft's sender, and re-checks the signed bytes before returning them.
 */
export async function signDraft(draft: SendDraft, hexSeed: string): Promise<{ rawTransaction: string; hash: string }> {
  if (!/^(0x)?[0-9a-fA-F]{102}$/.test(hexSeed)) throw new Error('Invalid wallet seed')
  // The signing library requires the 0x-prefixed form.
  hexSeed = hexSeed.startsWith('0x') ? hexSeed : `0x${hexSeed}`
  if (!sameAddress(addressOfSeed(hexSeed), draft.from)) {
    throw new Error('The unlocked wallet is not the sender of this transaction. Unlock the sending wallet and review again.')
  }
  const fields = draft.txData.to === null
    ? Object.fromEntries(Object.entries(draft.txData).filter(([k]) => k !== 'to'))
    : { ...draft.txData }
  const signed = await signTransaction(TransactionFactory.fromTxData(fields), hexSeed)
  const tx = decode(signed.rawTransaction)
  if (!tx.verifySignature() || !sameAddress(String(tx.getSenderAddress()), draft.from)) {
    throw new Error('Signed transaction does not match the reviewed sender')
  }
  return { rawTransaction: signed.rawTransaction, hash: txHashFromRaw(signed.rawTransaction) }
}
