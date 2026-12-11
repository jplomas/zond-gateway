import { toQAddress } from './address'
export function addressHexBody(addrStr: string | null | undefined): string | null {
  if (typeof addrStr !== 'string') return null
  try { return toQAddress(addrStr).slice(1) } catch { return null }
}
