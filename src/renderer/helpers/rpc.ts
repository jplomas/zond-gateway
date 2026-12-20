// JSON-RPC 2.0 client for QRL v2.0 execution-layer nodes.
//
// The namespace is `qrl_*` and addresses carry the `Q` prefix. Quantities and
// block tags use the same hex encoding the broader EVM ecosystem uses (0x…).

import { toQAddress } from './address'
import { validateRpcChainId } from './network-config'
import { hexToBigInt, shorToQrl } from './units'

export { formatShorAsQrl, hexToBigInt, nshorToShor, qrlToShor, shorToNshor, shorToQrl } from './units'

export { toQAddress }

let nextId = 1
const METHOD_NOT_FOUND = -32601

export class RpcError extends Error {
  code: number
  data?: unknown
  constructor(code: number, message: string, data?: unknown) {
    super(message)
    this.code = code
    this.data = data
  }
}


export async function jsonRpc<T = unknown>(
  url: string,
  method: string,
  params: unknown[] = [],
  init?: { signal?: AbortSignal }
): Promise<T> {
  if (!url) throw new Error('RPC URL is not configured')

  // In the desktop application every request goes through the main process,
  // which owns the list of endpoints that may be reached.
  const bridge = typeof window === 'undefined' ? undefined : window.zond
  if (bridge) {
    const json = await bridge.rpcCall(url, method, params)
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


export async function getBalance(url: string, address: string): Promise<number> {
  return shorToQrl(await getBalanceShor(url, address))
}

/** Exact balance in nShor. */
export async function getBalanceShor(url: string, address: string): Promise<bigint> {
  const hex = await jsonRpc<string>(url, 'qrl_getBalance', [toQAddress(address), 'latest'])
  return hexToBigInt(hex, 'balance')
}

export async function getChainId(url: string, signal: AbortSignal = AbortSignal.timeout(5000)): Promise<string> {
  const hex = await jsonRpc<string>(url, 'qrl_chainId', [], { signal })
  return validateRpcChainId(hex)
}

export async function getTransactionCount(url: string, address: string): Promise<bigint> {
  // 'pending' counts transactions already in the pool, so two sends in quick
  // succession do not reuse (and replace) the same nonce.
  const hex = await jsonRpc<string>(url, 'qrl_getTransactionCount', [toQAddress(address), 'pending'])
  return hexToBigInt(hex, 'nonce')
}

export async function getBaseFee(url: string): Promise<bigint> {
  const block = await jsonRpc<{ baseFeePerGas?: string }>(url, 'qrl_getBlockByNumber', ['latest', false])
  return hexToBigInt(block?.baseFeePerGas, 'base fee')
}

export async function getMaxPriorityFee(url: string): Promise<bigint> {
  let hex: string
  try {
    hex = await jsonRpc<string>(url, 'qrl_maxPriorityFeePerGas', [])
  } catch (err) {
    // Public gateways often do not expose this method; use a 1 Shor tip then.
    // Any other failure, or a malformed value, is an endpoint fault.
    if (err instanceof RpcError && err.code === METHOD_NOT_FOUND) return 1_000_000_000n
    throw err
  }
  return hexToBigInt(hex, 'priority fee')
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
  return hexToBigInt(hex, 'gas estimate')
}

/**
 * Broadcasts a signed transaction. `expectedHash` is the hash computed locally
 * from the signed bytes; the endpoint's reply is only compared with it and is
 * never used as the transaction's identity. Returns false when the endpoint
 * accepted the transaction but reported a different hash.
 */
export async function sendRawTransaction(url: string, rawTx: string, expectedHash: string): Promise<boolean> {
  const reply = await jsonRpc<unknown>(url, 'qrl_sendRawTransaction', [rawTx])
  return typeof reply === 'string' && reply.toLowerCase() === expectedHash.toLowerCase()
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

// A synced node's latest block is at most a few 60-second slots old.
const MAX_LATEST_BLOCK_AGE_S = 300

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
  const ageSeconds = Date.now() / 1000 - Number(hexToBigInt(block.timestamp, 'block timestamp'))
  return ageSeconds < MAX_LATEST_BLOCK_AGE_S
}

export async function callContract(url: string, from: string, to: string, data: string, value = 0n) {
  if (!/^0x(?:[0-9a-f]{2})*$/.test(data) || data.length > 96002) throw Error('Invalid call data.')
  const raw = await jsonRpc<string>(url, 'qrl_call', [{
    from: toQAddress(from), to: toQAddress(to), data, value: '0x' + value.toString(16),
  }, 'latest'])
  if (typeof raw !== 'string' || !/^0x(?:[0-9a-f]{2})*$/i.test(raw)) throw Error('Invalid call result.')
  return raw
}
