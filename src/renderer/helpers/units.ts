// Unit conversions and strict decoding of JSON-RPC quantities.
// Pure bigint math; no floating point on any value that is signed.

const QUANTITY = /^0x(?:0|[1-9a-f][0-9a-f]{0,63})$/

/**
 * Decodes a JSON-RPC quantity. A missing, empty or malformed value is an
 * endpoint fault and throws: it must never be read as zero.
 */
export function hexToBigInt(hex: unknown, label = 'quantity'): bigint {
  if (typeof hex !== 'string' || !QUANTITY.test(hex.toLowerCase())) {
    throw new Error(`RPC endpoint returned an invalid ${label}`)
  }
  return BigInt(hex)
}

// QRL v2.0 native balance uses 18 decimals: 1 QRL = 10^18 nShor.
// (1 Shor = 10^9 nShor, so 1 QRL = 10^9 Shor.)
const NSHOR_PER_QRL = 1_000_000_000_000_000_000n
const QRL_DECIMALS = 18

export function shorToQrl(nShor: bigint): number {
  // Display only. Split into integer + fractional parts to preserve precision
  // for large balances.
  const whole = nShor / NSHOR_PER_QRL
  const frac = nShor % NSHOR_PER_QRL
  const fracStr = frac.toString().padStart(QRL_DECIMALS, '0')
  return Number(`${whole}.${fracStr}`)
}

function parseDecimal(input: string | number, decimals: number, unit: bigint): bigint {
  const s = typeof input === 'number' ? input.toString() : input.trim()
  if (!s) return 0n
  if (!/^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(s)) throw new Error('Not a plain decimal amount')
  const [whole, frac = ''] = s.split('.')
  if (frac.length > decimals) throw new Error(`Amount has more than ${decimals} decimal places`)
  return BigInt(whole || '0') * unit + BigInt(frac.padEnd(decimals, '0') || '0')
}

export function qrlToShor(qrl: string | number): bigint {
  return parseDecimal(qrl, QRL_DECIMALS, NSHOR_PER_QRL)
}

function formatUnits(value: bigint, decimals: number, unit: bigint): string {
  const negative = value < 0n
  const abs = negative ? -value : value
  const whole = abs / unit
  const fracStr = (abs % unit).toString().padStart(decimals, '0').replace(/0+$/, '')
  const sign = negative ? '-' : ''
  return fracStr ? `${sign}${whole}.${fracStr}` : `${sign}${whole}`
}

// Full-precision decimal QRL string from a raw nShor amount: no exponential
// notation, trailing zeros trimmed.
export function formatShorAsQrl(nShor: bigint): string {
  return formatUnits(nShor, QRL_DECIMALS, NSHOR_PER_QRL)
}

// Gas prices are quoted in Shor, the QRL analogue of gwei: 1 QRL = 10^9 Shor,
// and 1 Shor = 10^9 nShor (the 18-decimal base unit fees are computed in).
const NSHOR_PER_SHOR = 1_000_000_000n
const SHOR_DECIMALS = 9

// Parse a decimal Shor amount (as typed by the user) into base-unit nShor.
export function shorToNshor(shor: string | number): bigint {
  return parseDecimal(shor, SHOR_DECIMALS, NSHOR_PER_SHOR)
}

// Format a base-unit nShor amount as a decimal Shor string, trailing zeros trimmed.
export function nshorToShor(nShor: bigint): string {
  return formatUnits(nShor, SHOR_DECIMALS, NSHOR_PER_SHOR)
}
