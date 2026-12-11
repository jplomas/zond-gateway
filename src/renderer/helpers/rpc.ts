// JSON-RPC 2.0 client for QRL v2.0 execution-layer nodes.
//
// The namespace is `qrl_*` and addresses carry the `Q` prefix. Quantities and
// block tags use the same hex encoding the broader EVM ecosystem uses (0x…).

import { toQAddress } from './address'
import { validateRpcChainId } from './network-config'

export { toQAddress }

let nextId = 1

export class RpcError extends Error {
  code: number
  data?: unknown
  constructor(code: number, message: string, data?: unknown) {
    super(message)
    this.code = code
    this.data = data
  }
}

type ElectronWindow = Window & {
  electron?: { ipcRenderer?: { invoke?: (channel: string, ...args: unknown[]) => Promise<unknown> } }
}

function electronIpc() {
  return typeof window === 'undefined' ? undefined : (window as ElectronWindow).electron?.ipcRenderer
}

export async function jsonRpc<T = unknown>(
  url: string,
  method: string,
  params: unknown[] = [],
  init?: { signal?: AbortSignal }
): Promise<T> {
  if (!url) throw new Error('RPC URL is not configured')

  const ipc = electronIpc()
  if (ipc?.invoke) {
    const json = (await ipc.invoke('rpc-call', {
      url,
      method,
      params,
    })) as { result?: T; error?: { code: number; message: string; data?: unknown } }
    if (json?.error) throw new RpcError(json.error.code, json.error.message, json.error.data)
    return json?.result as T
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params }),
    signal: init?.signal,
  })
  // Some gateways send a JSON-RPC error body with a non-2xx status
  // (e.g. 403 "Method not allowed"), so read the body before giving up.
  const json = (await res.json().catch(() => null)) as {
    result?: T
    error?: { code: number; message: string; data?: unknown }
  } | null
  if (!json || !('result' in json || 'error' in json)) throw new Error(`RPC HTTP ${res.status}`)
  if (json.error) throw new RpcError(json.error.code, json.error.message, json.error.data)
  return json.result as T
}


export function hexToBigInt(hex: string): bigint {
  if (!hex || hex === '0x') return 0n
  return BigInt(hex.startsWith('0x') ? hex : `0x${hex}`)
}

// QRL v2.0 native balance uses 18 decimals: 1 QRL = 10^18 nShor.
// (1 Shor = 10^9 nShor, so 1 QRL = 10^9 Shor.)
// See zond-stack/apps/explorer-backend/src/lib/balance.js.
const NSHOR_PER_QRL = 1_000_000_000_000_000_000n
const QRL_DECIMALS = 18

export function shorToQrl(nShor: bigint): number {
  // Split into integer + fractional parts to preserve precision for large balances.
  const whole = nShor / NSHOR_PER_QRL
  const frac = nShor % NSHOR_PER_QRL
  const fracStr = frac.toString().padStart(QRL_DECIMALS, '0')
  return Number(`${whole}.${fracStr}`)
}

export function qrlToShor(qrl: string | number): bigint {
  const s = typeof qrl === 'number' ? qrl.toString() : qrl.trim()
  if (!s) return 0n
  const [whole, frac = ''] = s.split('.')
  const padded = (frac + '0'.repeat(QRL_DECIMALS)).slice(0, QRL_DECIMALS)
  return BigInt(whole || '0') * NSHOR_PER_QRL + BigInt(padded || '0')
}

// Full-precision decimal QRL string from a raw nShor amount: no exponential
// notation, trailing zeros trimmed. Formats straight from the bigint so small
// fees (which Number()/toExponential would render as e.g. "2.1e-8") show in
// full, e.g. "0.000000021".
export function formatShorAsQrl(nShor: bigint): string {
  const negative = nShor < 0n
  const abs = negative ? -nShor : nShor
  const whole = abs / NSHOR_PER_QRL
  const frac = abs % NSHOR_PER_QRL
  const fracStr = frac.toString().padStart(QRL_DECIMALS, '0').replace(/0+$/, '')
  const sign = negative ? '-' : ''
  return fracStr ? `${sign}${whole}.${fracStr}` : `${sign}${whole}`
}

// Gas prices are quoted in Shor, the QRL analogue of gwei: 1 QRL = 10^9 Shor,
// and 1 Shor = 10^9 nShor (the 18-decimal base unit fees are computed in).
const NSHOR_PER_SHOR = 1_000_000_000n
const SHOR_DECIMALS = 9

// Parse a decimal Shor amount (as typed by the user) into base-unit nShor.
export function shorToNshor(shor: string | number): bigint {
  const s = typeof shor === 'number' ? shor.toString() : shor.trim()
  if (!s) return 0n
  const [whole, frac = ''] = s.split('.')
  const padded = (frac + '0'.repeat(SHOR_DECIMALS)).slice(0, SHOR_DECIMALS)
  return BigInt(whole || '0') * NSHOR_PER_SHOR + BigInt(padded || '0')
}

// Format a base-unit nShor amount as a decimal Shor string, trailing zeros trimmed.
export function nshorToShor(nShor: bigint): string {
  const negative = nShor < 0n
  const abs = negative ? -nShor : nShor
  const whole = abs / NSHOR_PER_SHOR
  const frac = abs % NSHOR_PER_SHOR
  const fracStr = frac.toString().padStart(SHOR_DECIMALS, '0').replace(/0+$/, '')
  const sign = negative ? '-' : ''
  return fracStr ? `${sign}${whole}.${fracStr}` : `${sign}${whole}`
}

export async function getBalance(url: string, address: string): Promise<number> {
  const hex = await jsonRpc<string>(url, 'qrl_getBalance', [toQAddress(address), 'latest'])
  return shorToQrl(hexToBigInt(hex))
}

export async function getChainId(url: string, signal: AbortSignal = AbortSignal.timeout(5000)): Promise<string> {
  const hex = await jsonRpc<string>(url, 'qrl_chainId', [], { signal })
  return validateRpcChainId(hex)
}

export async function getTransactionCount(url: string, address: string): Promise<bigint> {
  const hex = await jsonRpc<string>(url, 'qrl_getTransactionCount', [toQAddress(address), 'latest'])
  return hexToBigInt(hex)
}

export async function getBaseFee(url: string): Promise<bigint> {
  const block = await jsonRpc<{ baseFeePerGas?: string }>(url, 'qrl_getBlockByNumber', ['latest', false])
  return hexToBigInt(block?.baseFeePerGas ?? '0x0')
}

export async function getMaxPriorityFee(url: string): Promise<bigint> {
  try {
    const hex = await jsonRpc<string>(url, 'qrl_maxPriorityFeePerGas', [])
    return hexToBigInt(hex)
  } catch {
    return 1_000_000_000n
  }
}

export async function estimateGas(
  url: string,
  tx: { from: string; to?: string; value: string; data?: string }
): Promise<bigint> {
  const callObj = {
    from: toQAddress(tx.from),
    ...(tx.to ? {to:toQAddress(tx.to)} : {}),
    value: tx.value,
    ...(tx.data ? { data: tx.data } : {}),
  }
  const hex = await jsonRpc<string>(url, 'qrl_estimateGas', [callObj])
  return hexToBigInt(hex)
}

export async function sendRawTransaction(url: string, rawTx: string): Promise<string> {
  return jsonRpc<string>(url, 'qrl_sendRawTransaction', [rawTx])
}

export interface TxReceipt {
  status: string // '0x1' success, '0x0' failure
  blockNumber: string
  blockHash: string
  transactionHash: string
  from: string
  to: string | null
  gasUsed: string
}

export async function getTransactionReceipt(
  url: string,
  hash: string
): Promise<TxReceipt | null> {
  return jsonRpc<TxReceipt | null>(url, 'qrl_getTransactionReceipt', [hash])
}

export interface TxByHash {
  hash: string
  blockNumber: string | null
  blockHash: string | null
  from: string
  to: string | null
}

// Fallback for nodes/proxies where receipts aren't (yet) returned but the
// transaction is queryable. A non-null blockNumber means the tx has been
// mined; we can't distinguish success vs revert from this alone, so we treat
// any mined tx as confirmed when receipt isn't available.
export async function getTransactionByHash(
  url: string,
  hash: string
): Promise<TxByHash | null> {
  return jsonRpc<TxByHash | null>(url, 'qrl_getTransactionByHash', [hash])
}

// A synced node's latest block is at most a few 60-second slots old.
const MAX_LATEST_BLOCK_AGE_S = 300
const METHOD_NOT_FOUND = -32601

export async function isSynced(url: string, signal?: AbortSignal): Promise<boolean> {
  try {
    const result = await jsonRpc<boolean | object>(url, 'qrl_syncing', [], { signal })
    return result === false
  } catch (err) {
    if (!(err instanceof RpcError) || err.code !== METHOD_NOT_FOUND) throw err
  }
  // Public RPC gateways often block qrl_syncing; judge by the latest block's age instead.
  const block = await jsonRpc<{ timestamp: string } | null>(
    url,
    'qrl_getBlockByNumber',
    ['latest', false],
    { signal }
  )
  if (!block) return false
  const ageSeconds = Date.now() / 1000 - Number(hexToBigInt(block.timestamp))
  return ageSeconds < MAX_LATEST_BLOCK_AGE_S
}
