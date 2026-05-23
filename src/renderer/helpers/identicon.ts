// QRL v2 (Zond) addresses are "Q" + 40 lowercase hex chars (20 bytes from
// SHAKE-256(descriptor || pk)). The Identicon only needs the hex body to seed
// its visual hash — it doesn't care about checksum or "Q" prefix.

export const ADDRESS_HEX_LEN = 40
const HEX_REGEX = /^[0-9a-fA-F]+$/

export function addressHexBody(addrStr: string | null | undefined): string | null {
  if (typeof addrStr !== 'string') return null
  const trimmed = addrStr.trim()
  const body =
    trimmed.startsWith('Q') || trimmed.startsWith('q')
      ? trimmed.slice(1)
      : trimmed
  if (body.length !== ADDRESS_HEX_LEN || !HEX_REGEX.test(body)) return null
  return body.toLowerCase()
}
