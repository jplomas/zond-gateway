import { isValidAddress, isValidChecksumAddress, toChecksumAddress } from '@theqrl/wallet.js'

// QRL addresses are "Q" + 128 hex chars: 64 bytes of SHAKE-256(descriptor || pk).
export const ADDRESS_HEX_LEN = 128

/**
 * Normalises user input to the canonical "Q" + lowercase hex form.
 * Accepts a Q, 0x or no prefix. Any uppercase hex letter requires a valid checksum.
 * @throws If the input is not a 64-byte QRL address
 */
export function toQAddress(addr: string): string {
  const trimmed = addr.trim()
  const body = trimmed.replace(/^(q|0x)/i, '')
  if (!isValidAddress(`Q${body}`) || (/[A-F]/.test(body) && !isValidChecksumAddress(`Q${body}`))) {
    throw new Error(`Not a valid QRL address (expected Q + ${ADDRESS_HEX_LEN} hex characters): ${addr}`)
  }
  return `Q${body.toLowerCase()}`
}

/**
 * The checksummed (mixed-case) form of an address, for display, copying and
 * QR codes. A checksummed address that is mistyped or damaged in transit is
 * rejected on entry; an all-lowercase one cannot be checked. Returns the input
 * unchanged if it is not a valid address.
 */
export function toChecksumQAddress(addr: string | undefined | null): string {
  if (!addr) return ''
  try { return toChecksumAddress(toQAddress(addr)) }
  catch { return addr }
}

/** Compare complete validated 64-byte addresses. No prefix matching. */
export function addressMatches(expected: string, derived: string): boolean {
  try { return toQAddress(expected) === toQAddress(derived) }
  catch { return false }
}

/**
 * Splits an address into groups of `size` characters (after the "Q") so a
 * person can compare a 128-character address group by group.
 */
export function groupAddress(address: string, size = 16): string[] {
  const body = address.slice(1)
  const groups: string[] = []
  for (let i = 0; i < body.length; i += size) groups.push(body.slice(i, i + size))
  if (groups.length) groups[0] = `Q${groups[0]}`
  return groups
}

/**
 * Shortens a QRL address for display purposes
 * @param address The full QRL address
 * @param maxLength The maximum length of the shortened address
 * @returns Shortened address in format Q[first 4 hex chars]...[last 8 hex chars]
 */
export const shortenAddress = (address: string, maxLength?: number): string => {
  if (!address) return ''

  // Always take 5 characters from the left side
  const leftChars = 5
  const ellipsis = '...'

  if (maxLength) {
    // Calculate remaining characters for the right side
    const rightChars = maxLength - leftChars - ellipsis.length
    if (address.length <= maxLength) return address
    return `${address.slice(0, leftChars)}${ellipsis}${address.slice(-rightChars)}`
  }

  // Default behavior: show 5 chars from left and 8 from right
  return `${address.slice(0, leftChars)}${ellipsis}${address.slice(-8)}`
}
