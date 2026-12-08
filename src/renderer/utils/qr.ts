/**
 * Multi-frame QR chunking + envelope helpers.
 *
 * Wire-compatible with the zond-stack offline signer
 * (apps/wallet-web/src/utils/qr.js). The per-frame object shape
 * ({ v, p, t, d, c, s?, e?, n? }) and the base85/CRC defaults must stay in
 * lockstep with that implementation, otherwise the airgapped phone signer
 * cannot read the frames we emit, nor we the frames it returns.
 */

import QRCode from 'qrcode'
import { base85Encode, calculateCRC, generateSessionId } from './qrCrypto'

export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H'

export interface QrSettings {
  errorCorrectionLevel?: ErrorCorrectionLevel
  compactCRC?: boolean
  omitSessionId?: boolean
  useBase85?: boolean
  skipEncryption?: boolean
}

export const QR_DEFAULTS: Required<QrSettings> = {
  errorCorrectionLevel: 'M',
  compactCRC: true,
  omitSessionId: false,
  useBase85: true,
  skipEncryption: true,
}

export const EC_CAPACITY: Record<ErrorCorrectionLevel, number> = { L: 858, M: 666, Q: 482, H: 364 }

export interface QrDataObject {
  v: 2
  p: number // 1-based page index
  t: number // total pages
  d: string // chunk payload (base85 text)
  c: string // CRC of the chunk
  s?: string // session id
  e?: string // encoding flag ('85' = base85)
  n?: number // 1 = no encryption
}

export interface QrFrame {
  dataUrl: string
  page: number
  totalPages: number
}

export function calculateOverhead(settings: QrSettings = {}): number {
  const opts = { ...QR_DEFAULTS, ...settings }
  let overhead = 35
  overhead += opts.compactCRC ? 1 : 8
  if (!opts.omitSessionId) overhead += 22
  if (opts.useBase85) overhead += 9
  if (opts.skipEncryption) overhead += 6
  return overhead
}

export function calculatePayloadSize(settings: QrSettings = {}): number {
  const opts = { ...QR_DEFAULTS, ...settings }
  const capacity = EC_CAPACITY[opts.errorCorrectionLevel] || EC_CAPACITY.M
  return capacity - calculateOverhead(opts)
}

export function chunkData(data: string, chunkSize: number): string[] {
  const chunks: string[] = []
  for (let i = 0; i < data.length; i += chunkSize) {
    chunks.push(data.slice(i, i + chunkSize))
  }
  return chunks
}

export async function createQRDataObjects(
  encodedData: string,
  settings: QrSettings = {}
): Promise<QrDataObject[]> {
  const opts = { ...QR_DEFAULTS, ...settings }
  const chunkSize = calculatePayloadSize(opts)
  const chunks = chunkData(encodedData, chunkSize)
  const sessionId = opts.omitSessionId ? undefined : generateSessionId()

  const dataObjects: QrDataObject[] = []
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i]
    const obj: QrDataObject = {
      v: 2,
      p: i + 1,
      t: chunks.length,
      d: chunk,
      c: await calculateCRC(chunk, { compact: opts.compactCRC }),
    }
    if (sessionId !== undefined) obj.s = sessionId
    if (opts.useBase85) obj.e = '85'
    if (opts.skipEncryption) obj.n = 1
    dataObjects.push(obj)
  }
  return dataObjects
}

export async function generateQRCode(
  dataObject: QrDataObject,
  settings: QrSettings = {}
): Promise<string> {
  const opts = { ...QR_DEFAULTS, ...settings }
  return await QRCode.toDataURL(JSON.stringify(dataObject), {
    errorCorrectionLevel: opts.errorCorrectionLevel,
    margin: 2,
    width: 300,
  })
}

/**
 * Encode an arbitrary JSON-serialisable object into a set of QR frames using
 * the same pipeline the offline signer expects: JSON → UTF-8 → base85 →
 * chunked frames. The transaction data we carry is public, so (matching the
 * reference) no encryption layer is applied.
 */
export async function encodeObjectToQRFrames(
  obj: unknown,
  settings: QrSettings = {}
): Promise<QrFrame[]> {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(obj))
  const encoded = base85Encode(jsonBytes)
  const dataObjects = await createQRDataObjects(encoded, settings)
  const frames: QrFrame[] = []
  for (const o of dataObjects) {
    frames.push({ dataUrl: await generateQRCode(o, settings), page: o.p, totalPages: o.t })
  }
  return frames
}

export interface NormalizedQr {
  page: number
  totalPages: number
  payload: string
  crc: string
  sid?: string
  encoding?: string | null
  noEncryption?: boolean
}

export type ParseResult =
  | { valid: true; data: NormalizedQr }
  | { valid: false; error: string }

export function parseQRCode(content: string): ParseResult {
  try {
    const data = JSON.parse(content)
    const isV2 = data.v === 2
    const normalized: NormalizedQr = isV2
      ? {
          page: data.p,
          totalPages: data.t,
          payload: data.d,
          crc: data.c,
          sid: data.s,
          encoding: data.e === '85' ? 'base85' : data.e || null,
          noEncryption: data.n === 1,
        }
      : {
          page: data.page,
          totalPages: data.totalPages,
          payload: data.payload,
          crc: data.crc,
          sid: data.sid,
          noEncryption: false,
        }

    if (
      normalized.page === undefined ||
      normalized.totalPages === undefined ||
      normalized.payload === undefined ||
      normalized.crc === undefined
    ) {
      return { valid: false, error: 'Missing required fields' }
    }
    if (typeof normalized.page !== 'number' || !Number.isInteger(normalized.page)) {
      return { valid: false, error: 'Invalid page number' }
    }
    if (typeof normalized.totalPages !== 'number' || !Number.isInteger(normalized.totalPages)) {
      return { valid: false, error: 'Invalid totalPages' }
    }
    if (normalized.page < 1 || normalized.page > normalized.totalPages) {
      return { valid: false, error: 'Page out of range' }
    }

    return { valid: true, data: normalized }
  } catch {
    return { valid: false, error: 'Failed to parse QR code JSON' }
  }
}

export function reassembleChunks(qrDataObjects: NormalizedQr[]): string {
  return [...qrDataObjects]
    .sort((a, b) => a.page - b.page)
    .map(obj => obj.payload)
    .join('')
}
