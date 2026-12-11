/**
 * QR-specific encoding utilities — base85, CRC, session IDs.
 *
 * This mirrors the wire format used by the zond-stack offline signer
 * (apps/wallet-web/src/utils/qrCrypto.js) byte-for-byte so the QR frames
 * produced/consumed here interoperate with the airgapped phone signer.
 * Do not change the base85 alphabet or the CRC scheme without updating both
 * ends in lockstep.
 *
 * Kept separate from wallet crypto (scrypt / AES) in ./crypto.ts.
 */

// Base85 alphabet (RFC 1924 variant — JSON-safe)
const B85 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~'
const B85_LOOKUP: Record<string, number> = {}
for (let i = 0; i < 85; i++) B85_LOOKUP[B85[i]] = i

export function base85Encode(bytes: Uint8Array): string {
  let result = ''
  let i = 0
  while (i < bytes.length) {
    const remaining = bytes.length - i
    const blockLen = Math.min(4, remaining)
    let n = 0
    for (let j = 0; j < 4; j++) {
      n = n * 256 + (j < blockLen ? bytes[i + j] : 0)
    }
    const chars: string[] = []
    for (let j = 0; j < 5; j++) {
      chars.unshift(B85[n % 85])
      n = Math.floor(n / 85)
    }
    result += chars.slice(0, blockLen < 4 ? blockLen + 1 : 5).join('')
    i += blockLen
  }
  return result
}

export function base85Decode(str: string): Uint8Array {
  const bytes: number[] = []
  let i = 0
  while (i < str.length) {
    const remaining = str.length - i
    const blockLen = Math.min(5, remaining)
    let n = 0
    for (let j = 0; j < 5; j++) {
      n = n * 85 + (j < blockLen ? B85_LOOKUP[str[i + j]] : 84)
    }
    const outLen = blockLen < 5 ? blockLen - 1 : 4
    for (let j = 0; j < outLen; j++) {
      bytes.push(Math.floor(n / Math.pow(256, 3 - j)) % 256)
    }
    i += blockLen
  }
  return new Uint8Array(bytes)
}

export async function calculateCRC(
  payload: string,
  options: { compact?: boolean } = {}
): Promise<string> {
  const data = new TextEncoder().encode(payload)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = new Uint8Array(hashBuffer)
  if (options.compact) {
    let sum = 0
    for (let i = 0; i < hashArray.length; i++) sum += hashArray[i]
    return String(sum % 10)
  }
  let hex = ''
  for (let i = 0; i < 4; i++) hex += hashArray[i].toString(16).padStart(2, '0')
  return hex.toUpperCase()
}

export async function verifyCRC(payload: string, crc: string): Promise<boolean> {
  const isCompact = crc.length === 1 && /^[0-9]$/.test(crc)
  const calculated = await calculateCRC(payload, { compact: isCompact })
  return calculated === (isCompact ? crc : crc.toUpperCase())
}

export function generateSessionId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  let hex = ''
  for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, '0')
  return hex.toUpperCase()
}
