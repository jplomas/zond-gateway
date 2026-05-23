// JSON-RPC 2.0 client for Zond (QRL Ethereum-compatible) nodes.
//
// The execution layer namespace is `qrl_*` (not `eth_*`) and addresses must
// carry the `Q` prefix when passed to the node. Quantities and block tags
// follow the standard Ethereum hex encoding.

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

const WEI_PER_QRL = 1_000_000_000n // gqrl uses 9 decimals (gwei-equivalent)

export function shorToQrl(shor: bigint): number {
  const whole = shor / WEI_PER_QRL
  const frac = shor % WEI_PER_QRL
  return Number(whole) + Number(frac) / Number(WEI_PER_QRL)
}

export function qrlToShor(qrl: string | number): bigint {
  const s = typeof qrl === 'number' ? qrl.toString() : qrl.trim()
  const [whole, frac = ''] = s.split('.')
  const padded = (frac + '000000000').slice(0, 9)
  return BigInt(whole || '0') * WEI_PER_QRL + BigInt(padded || '0')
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

export async function isSynced(url: string, signal?: AbortSignal): Promise<boolean> {
  const result = await jsonRpc<boolean | object>(url, 'qrl_syncing', [], { signal })
  return result === false
}
