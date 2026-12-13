import { app } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { RpcReply } from 'shared/bridge'
import { TESTNET, validateCustomNetwork, validateRpcChainId } from '../renderer/helpers/network-config'
import { handle } from './security'

// JSON-RPC proxy for the renderer (the page itself may not open connections).
// The main process owns the list of endpoints that may be reached.

const SETTINGS_FILE = 'qrl-network-settings.json'
const BUILT_IN_ORIGINS = new Set<string>([
  'http://127.0.0.1:8545',
  'http://localhost:8545',
  new URL(TESTNET.endpoint).origin,
])
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024
const MAX_REQUEST_CHARS = 300_000
const CALL_TIMEOUT_MS = 15_000
const TEST_TIMEOUT_MS = 5_000
const METHOD = /^(?:qrl|net|web3)_[A-Za-z0-9]{1,64}$/

let customEndpoint = ''

const settingsPath = () => join(app.getPath('userData'), SETTINGS_FILE)

/** Returns the normalised endpoint, or '' when it is not an acceptable RPC URL. */
function checkedEndpoint(value: unknown): string {
  if (typeof value !== 'string' || value.length > 2048) return ''
  try {
    return validateCustomNetwork(value, '1').endpoint
  } catch {
    return ''
  }
}

export function loadSavedEndpoint(): void {
  try {
    if (!existsSync(settingsPath())) return
    customEndpoint = checkedEndpoint(JSON.parse(readFileSync(settingsPath(), 'utf-8'))?.endpoint)
  } catch {
    customEndpoint = ''
  }
}

async function postJson(url: string, body: string, timeoutMs: number): Promise<unknown> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    // A redirect could point the request at a host that was never allowed.
    redirect: 'error',
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (Number(res.headers.get('content-length') ?? 0) > MAX_RESPONSE_BYTES) throw new Error('RPC response is too large')
  const reader = res.body?.getReader()
  if (!reader) throw new Error(`HTTP ${res.status}`)
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_RESPONSE_BYTES) {
      await reader.cancel()
      throw new Error('RPC response is too large')
    }
    chunks.push(value)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf-8'))
  } catch {
    // Some gateways answer with a non-JSON body on errors.
    throw new Error(`HTTP ${res.status}`)
  }
}

function asReply(json: unknown, status = 'invalid response'): RpcReply {
  if (json && typeof json === 'object' && !Array.isArray(json) && ('result' in json || 'error' in json)) {
    const { result, error } = json as { result?: unknown; error?: unknown }
    if (error && typeof error === 'object') {
      const { code, message, data } = error as { code?: unknown; message?: unknown; data?: unknown }
      return { error: { code: typeof code === 'number' ? code : -32000, message: String(message ?? 'RPC error').slice(0, 2000), data } }
    }
    return { result }
  }
  throw new Error(`RPC ${status}`)
}

export function registerRpcHandlers(): void {
  handle('set-rpc-endpoint', (value: unknown) => {
    customEndpoint = checkedEndpoint(value)
    try {
      writeFileSync(settingsPath(), JSON.stringify({ endpoint: customEndpoint }), { mode: 0o600 })
    } catch {
      // The endpoint still applies for this run.
    }
    return customEndpoint !== ''
  })

  // Connectivity probe for an unsaved endpoint. It can reach any http(s) URL
  // the user types, so it sends a fixed request and returns nothing but a
  // validated chain ID.
  handle('rpc-test', async (payload: { url?: unknown }) => {
    const url = checkedEndpoint(payload?.url)
    if (!url) throw new Error('Enter a valid HTTP or HTTPS RPC URL.')
    const reply = asReply(await postJson(url, JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'qrl_chainId', params: [] }), TEST_TIMEOUT_MS))
    if (reply.error) throw new Error('RPC endpoint returned an error')
    return validateRpcChainId(reply.result)
  })

  handle('rpc-call', async (payload: { url?: unknown; method?: unknown; params?: unknown }) => {
    const { url, method, params = [] } = payload ?? {}
    if (typeof url !== 'string' || typeof method !== 'string' || !METHOD.test(method) || !Array.isArray(params)) {
      throw new Error('rpc-call: invalid request')
    }
    let origin: string
    try {
      origin = new URL(url).origin
    } catch {
      throw new Error('rpc-call: invalid URL')
    }
    if (url !== customEndpoint && !(BUILT_IN_ORIGINS.has(origin) && checkedEndpoint(url) === url)) {
      throw new Error('rpc-call: endpoint is not the configured network')
    }
    const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
    if (body.length > MAX_REQUEST_CHARS) throw new Error('rpc-call: request is too large')
    return asReply(await postJson(url, body, CALL_TIMEOUT_MS))
  })
}
