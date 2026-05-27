// JSON-RPC 2.0 client for QRL v2.0 execution-layer nodes.
//
// The namespace is `qrl_*` and addresses carry the `Q` prefix. Quantities and
// block tags use the same hex encoding the broader EVM ecosystem uses (0x…).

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

function hasElectronIpc(): boolean {
  return typeof window !== 'undefined' && !!(window as any)?.electron?.ipcRenderer?.invoke
}

export async function jsonRpc<T = unknown>(
  url: string,
  method: string,
  params: unknown[] = [],
  init?: { signal?: AbortSignal }
): Promise<T> {
  if (!url) throw new Error('RPC URL is not configured')

  if (hasElectronIpc()) {
    const json = (await (window as any).electron.ipcRenderer.invoke('rpc-call', {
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
  if (!res.ok) throw new Error(`RPC HTTP ${res.status}`)
  const json = (await res.json()) as {
    result?: T
    error?: { code: number; message: string; data?: unknown }
  }
  if (json.error) throw new RpcError(json.error.code, json.error.message, json.error.data)
  return json.result as T
}

export function toQAddress(addr: string): string {
  const trimmed = addr.trim()
  if (/^Q[0-9a-fA-F]{40}$/.test(trimmed)) return trimmed
  const noPrefix = trimmed.startsWith('0x') || trimmed.startsWith('0X') ? trimmed.slice(2) : trimmed
  if (!/^[0-9a-fA-F]{40}$/.test(noPrefix)) {
    throw new Error(`Not a 20-byte address: ${addr}`)
  }
  return `Q${noPrefix}`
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

export async function getBalance(url: string, address: string): Promise<number> {
  const hex = await jsonRpc<string>(url, 'qrl_getBalance', [toQAddress(address), 'latest'])
  return shorToQrl(hexToBigInt(hex))
}

export async function getChainId(url: string): Promise<number> {
  const hex = await jsonRpc<string>(url, 'qrl_chainId', [])
  return Number(hexToBigInt(hex))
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
  tx: { from: string; to: string; value: string; data?: string }
): Promise<bigint> {
  const callObj = {
    from: toQAddress(tx.from),
    to: toQAddress(tx.to),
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

export async function isSynced(url: string, signal?: AbortSignal): Promise<boolean> {
  const result = await jsonRpc<boolean | object>(url, 'qrl_syncing', [], { signal })
  return result === false
}
