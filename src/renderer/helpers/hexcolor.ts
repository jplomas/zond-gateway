export function hexToColor(hex: string): string {
  const b0 = parseInt(hex.substring(0, 2), 16)
  const b1 = parseInt(hex.substring(2, 4), 16)
  const b2 = parseInt(hex.substring(4, 6), 16)
  const hue = (b0 * 360) / 256
  const sat = 50 + (b1 * 30) / 256
  const lit = 40 + (b2 * 15) / 256
  return `hsl(${hue}, ${sat}%, ${lit}%)`
}
