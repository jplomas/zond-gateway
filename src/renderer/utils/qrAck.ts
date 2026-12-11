/**
 * Bidirectional airgap handshake — the receiver (this desktop) broadcasts a
 * compact "ACK" QR describing which signed-tx frames it has read so far, and
 * the sender (the phone) reads it to re-show only the frames still missing and
 * to learn when the transfer is complete.
 *
 * The ACK frame is a single small JSON QR, distinct from the data frames: it
 * carries `a:1` and no `p/d/c`, so the data-frame parser (parseQRCode) rejects
 * it and vice-versa — the two optical channels never cross-talk. Integrity is
 * covered by the QR code's own error correction, so no app-level CRC is needed.
 *
 * The exact same bitfield/byte layout is implemented on the phone
 * (zond-stack apps/wallet-web/src/utils/qrAck.js) and must stay in lockstep.
 */

import QRCode from 'qrcode'

export interface AckFrame {
  v: 2
  a: 1
  s?: string // session id, echoed from the data frames
  t: number // total pages
  r: string // received bitfield, hex (little-endian bit order within each byte)
}

// Hex bitfield: page p (1-based) -> bit index i = p-1 -> byte i>>3, bit i&7.
export function encodeBitfield(received: Iterable<number>, total: number): string {
  const bytes = new Uint8Array(Math.ceil(total / 8))
  for (const p of received) {
    if (!Number.isInteger(p) || p < 1 || p > total) continue
    const i = p - 1
    bytes[i >> 3] |= 1 << (i & 7)
  }
  let hex = ''
  for (const b of bytes) hex += b.toString(16).padStart(2, '0')
  return hex
}

export function decodeBitfield(hex: string, total: number): Set<number> {
  const received = new Set<number>()
  for (let i = 0; i < total; i++) {
    const byte = parseInt(hex.slice((i >> 3) * 2, (i >> 3) * 2 + 2), 16)
    if (!Number.isNaN(byte) && byte & (1 << (i & 7))) received.add(i + 1)
  }
  return received
}

export function buildAckFrame(
  received: Iterable<number>,
  total: number,
  sessionId?: string
): AckFrame {
  const frame: AckFrame = { v: 2, a: 1, t: total, r: encodeBitfield(received, total) }
  if (sessionId) frame.s = sessionId
  return frame
}

export async function generateAckQR(frame: AckFrame): Promise<string> {
  return QRCode.toDataURL(JSON.stringify(frame), {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 240,
  })
}

// Parse a scanned ACK frame (used on the phone). Returns null for anything that
// isn't a well-formed ACK or doesn't match the expected session/total.
export function parseAckFrame(
  content: string,
  expected?: { sessionId?: string | null; total?: number }
): { received: Set<number>; total: number } | null {
  try {
    const data = JSON.parse(content)
    if (data?.a !== 1 || typeof data.t !== 'number' || typeof data.r !== 'string') return null
    if (expected?.sessionId && data.s && data.s !== expected.sessionId) return null
    if (expected?.total && data.t !== expected.total) return null
    return { received: decodeBitfield(data.r, data.t), total: data.t }
  } catch {
    return null
  }
}

export function isComplete(received: Set<number>, total: number): boolean {
  if (total <= 0) return false
  for (let p = 1; p <= total; p++) if (!received.has(p)) return false
  return true
}
