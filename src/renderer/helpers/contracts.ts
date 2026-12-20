import { defaultAbiCoder as abi } from '@theqrl/abi'
import { keccak_256, keccak_512 } from '@noble/hashes/sha3.js'
import { bytesToHex } from '@noble/hashes/utils.js'
import { toQAddress, toChecksumQAddress } from './address.ts'

export type AssetKind = 'QRC-20' | 'QRC-721'
export interface Asset {
  kind: AssetKind
  contract: string
  name: string
  symbol: string
  balance: bigint
  decimals: number
  enumerable: boolean
}
export interface AssetTransfer {
  contract: string
  data: string
  description: string
  destination: string
  unchecksummed: boolean
  sender: string
  chain: string
  endpoint: string
}

export function parseUnits(text: string, decimals: number) {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 255 ||
      text.length > 335 || !/^(0|[1-9]\d*)(\.\d+)?$/.test(text)) throw Error('Enter a decimal amount.')
  const [whole, fraction = ''] = text.split('.')
  if (fraction.length > decimals) throw Error(`Use at most ${decimals} decimal places.`)
  const value = BigInt(whole + fraction.padEnd(decimals, '0'))
  if (value >= 1n << 256n) throw Error('Value exceeds uint256.')
  return value
}

export function formatUnits(value: bigint, decimals: number) {
  const digits = value.toString().padStart(decimals + 1, '0')
  if (!decimals) return digits
  const fraction = digits.slice(-decimals).replace(/0+$/, '')
  return digits.slice(0, -decimals) + (fraction ? '.' + fraction : '')
}

// Hyperion uses Keccak-512 selectors and 64-byte ABI words.
export function encodeCall(signature: string, args: unknown[] = []) {
  const selector = bytesToHex(keccak_512(new TextEncoder().encode(signature)).slice(0, 4))
  const types = signature.slice(signature.indexOf('(') + 1, -1)
  return '0x' + selector + abi.encode(types ? types.split(',') : [], args).slice(2)
}

export function decodeResult(type: string, raw: string) {
  if (typeof raw !== 'string' || raw.length > 131074 || !/^0x[\da-f]+$/i.test(raw))
    throw Error('Missing or invalid contract result.')
  const value = abi.decode([type], raw)[0]
  if (abi.encode([type], [value]) !== raw.toLowerCase()) throw Error('Invalid ABI response.')
  return String(value)
}

export type ReadContract = (contract: string, data: string) => Promise<string>

export async function inspectAsset(read: ReadContract, contract: string, kind: AssetKind, owner: string): Promise<Asset> {
  const get = async (signature: string, type: string, args?: unknown[]) =>
    decodeResult(type, await read(contract, encodeCall(signature, args)))
  const supports = async (id: string) => await get('supportsInterface(bytes4)', 'bool', [id]) === 'true'
  if (kind === 'QRC-721' && !await supports('0x3a8c2d9a')) throw Error('This contract does not report QRC-721 support.')
  const [name, symbol, balance, decimals, enumerable] = await Promise.all([
    get('name()', 'string').catch(() => ''),
    get('symbol()', 'string').catch(() => ''),
    get('balanceOf(address)', 'uint256', [owner]),
    kind === 'QRC-20' ? get('decimals()', 'uint8') : '0',
    kind === 'QRC-721' && supports('0xe90ed9c5').catch(() => false),
  ])
  const label = (s: string) => s.replace(/[\p{Cc}\p{Cf}]/gu, '').trim().slice(0, 64)
  return { contract, kind, name: label(name), symbol: label(symbol), balance: BigInt(balance), decimals: Number(decimals), enumerable }
}

export function transfer(asset: Asset, owner: string, recipient: string, input: string) {
  const to = toQAddress(recipient)
  if (to === 'Q' + '0'.repeat(128)) throw Error('Cannot send to the zero address.')
  const value = parseUnits(input, asset.decimals)
  const nft = asset.kind === 'QRC-721'
  if (!nft && (!value || value > asset.balance)) throw Error('Enter a positive amount within your token balance.')
  const data = nft ? encodeCall('safeTransferFrom(address,address,uint256)', [owner, to, value])
    : encodeCall('transfer(address,uint256)', [to, value])
  const quantity = nft ? '#' + value : formatUnits(value, asset.decimals) + ' (' + value + ' base units)'
  return { contract: asset.contract, data, destination: toChecksumQAddress(to),
    unchecksummed: !/[A-F]/.test(recipient.trim().replace(/^(q|0x)/i, '')),
    description: [asset.kind, quantity, asset.symbol].join(' ') }
}

// QRNS uses the 32-byte ENS namehash even on the 64-byte VM. Only accept
// plain ASCII DNS labels here, without silently transforming Unicode names.
export function namehash(input: string) {
  if (input.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+qrl$/i.test(input))
    throw Error('Enter an ASCII name ending in .qrl.')
  const bytes = new TextEncoder()
  let node = new Uint8Array(32)
  for (const label of input.toLowerCase().split('.').reverse()) {
    const pair = new Uint8Array(64)
    pair.set(node)
    pair.set(keccak_256(bytes.encode(label)), 32)
    node = new Uint8Array(keccak_256(pair))
  }
  return '0x' + bytesToHex(node)
}

export async function resolveName(read: ReadContract, registry: string, name: string) {
  const node = namehash(name)
  const lookup = async (contract: string, method: string) => {
    const result = decodeResult('address', await read(contract, encodeCall(method, [node])))
    if (toQAddress(result) === 'Q' + '0'.repeat(128)) throw Error('Name has no resolver or address.')
    return toChecksumQAddress(result)
  }
  const resolver = await lookup(toQAddress(registry), 'resolver(bytes32)')
  return lookup(resolver, 'addr(bytes32)')
}

export interface NFT {
  id: string
  uri: string
  title?: string
  image?: string
  remoteImage?: string
  mediaHost?: string
  mediaStatus?: 'loading' | 'permission' | 'denied' | 'failed'
  description?: string
  attributes?: string[]
}

// Match Web3 Wallet's gateway, subject to the same permission as any HTTPS host.
export function remoteUrl(value: string, base?: string) {
  if (!value || value.length > 4096) return
  const cid = value.replace(/^ipfs:\/\/(?:ipfs\/)?/i, '')
  if (/^(?:Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{20,})(?:\/.*)?$/i.test(cid))
    return 'https://ipfs.io/ipfs/' + cid
  try {
    const url = new URL(value, base)
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port) return url.href
  } catch { /* Unsupported URI. */ }
}

export function nftMetadata(id: string, uri: string, remoteJson?: string): NFT {
  const item: NFT = { id, uri }
  const match = /^data:application\/json(?:;charset=utf-8)?(;base64)?,(.*)$/i.exec(uri)
  if (!match && !remoteJson) return item
  try {
    const json = JSON.parse(remoteJson ?? (match && match[1]
      ? new TextDecoder().decode(Uint8Array.from(atob(match[2]), c => c.charCodeAt(0)))
      : decodeURIComponent(match?.[2] ?? '')))
    if (typeof json?.name === 'string') item.title = json.name.slice(0, 100)
    if (typeof json?.description === 'string') item.description = json.description.slice(0, 1000)
    if (typeof json?.image === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/]+=*$/i.test(json.image))
      item.image = json.image
    else if (typeof json?.image === 'string') {
      const url = remoteUrl(json.image, remoteJson ? remoteUrl(uri) : undefined)
      if (url) item.remoteImage = url
    }
    if (Array.isArray(json?.attributes)) {
      item.attributes = []
      for (const attr of json.attributes.slice(0, 30)) {
        if (typeof attr?.trait_type === 'string' && ['string', 'number'].includes(typeof attr.value))
          item.attributes.push((attr.trait_type + ' · ' + attr.value).slice(0, 200))
      }
    }
  } catch { /* The ID and URI are still useful without display metadata. */ }
  return item
}
