// Address icon styles, ported from the zondicon project. Every style is drawn
// from the 64 address bytes alone, so the same address always gets the same
// picture. "zondicon" is the default and the most distinctive; the others
// carry less of the address and are easier to confuse.
export const IDENTICON_STYLES = ['zondicon', 'geometric', 'ring', 'blockies', 'emoji'] as const
export type IdenticonStyle = (typeof IDENTICON_STYLES)[number]
export const DEFAULT_IDENTICON_STYLE: IdenticonStyle = 'zondicon'

export const IDENTICON_STYLE_LABELS: Record<IdenticonStyle, string> = {
  zondicon: 'Zondicon',
  geometric: 'Shapes',
  ring: 'Ring',
  blockies: 'Blocks',
  emoji: 'Emoji',
}

export const hexByte = (hex: string, i: number): number => parseInt(hex.substring(i * 2, i * 2 + 2), 16) || 0

/** A 32-bit rolling hash over every address byte. */
export function checksum(hex: string): number {
  let sum = 0
  for (let i = 0; i < hex.length; i += 2) sum = (sum * 31 + (parseInt(hex.substring(i, i + 2), 16) || 0)) >>> 0
  return sum
}

// --- zondicon: 7×7 mirrored grid from a xorshift128 stream ---
export const ZONDICON_GRID = 7

/** Row-major on/off cells of the left half (including the middle column). */
export function zondiconCells(hex: string): boolean[] {
  let s0 = 0x12345678
  let s1 = 0x9abcdef0
  let s2 = 0xdeadbeef
  let s3 = 0xcafebabe
  for (let i = 0; i < hex.length; i += 2) {
    const b = parseInt(hex.substring(i, i + 2), 16) || 0
    s0 = ((s0 ^ b) * 0x01000193) >>> 0
    s1 = ((s1 ^ (b << 3)) * 0x01000193) >>> 0
    s2 = ((s2 ^ (b << 5)) * 0x01000193) >>> 0
    s3 = ((s3 ^ (b << 7)) * 0x01000193) >>> 0
  }
  const next = () => {
    let t = s3
    t ^= t << 11
    t ^= t >>> 8
    s3 = s2
    s2 = s1
    s1 = s0
    t ^= s0
    t ^= s0 >>> 19
    s0 = t >>> 0
    return s0
  }
  const cells: boolean[] = []
  const half = Math.ceil(ZONDICON_GRID / 2)
  for (let i = 0; i < ZONDICON_GRID * half; i++) cells.push((next() & 1) === 1)
  return cells
}

// --- blockies: 4×4 mirrored grid ---
export const BLOCKIES_GRID = 4

export function blockiesCells(hex: string): boolean[] {
  const cs = checksum(hex)
  const half = Math.ceil(BLOCKIES_GRID / 2)
  const cells: boolean[] = []
  for (let y = 0; y < BLOCKIES_GRID; y++) {
    for (let x = 0; x < half; x++) {
      const idx = y * half + x
      cells.push(((cs >> (idx % 32)) & 1) === 1 || (hexByte(hex, idx % 48) & 1) === 1)
    }
  }
  return cells
}

export const blockiesBackground = (hex: string): string => `hsl(${(hexByte(hex, 6) * 360) / 256}, 30%, 85%)`

// --- geometric: 3×3 grid of shapes ---
const SHAPES = ['circle', 'square', 'triangle', 'diamond'] as const
export interface GeoCell { shape: (typeof SHAPES)[number]; filled: boolean; color: string; points: string; cx: number; cy: number; r: number }

export function geometricCells(hex: string): GeoCell[] {
  const cs = checksum(hex)
  const hue = (hexByte(hex, 0) * 360) / 256
  return Array.from({ length: 9 }, (_, i) => {
    const byte = hexByte(hex, i)
    const shape = SHAPES[byte % SHAPES.length]
    const filled = ((cs >> i) & 1) === 1
    const cx = (i % 3) * 10 + 5
    const cy = Math.floor(i / 3) * 10 + 5
    const r = filled ? 4 : 3
    const points =
      shape === 'triangle'
        ? `${cx},${cy - r} ${cx - r},${cy + r} ${cx + r},${cy + r}`
        : shape === 'diamond'
          ? `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`
          : `${cx - r},${cy - r} ${cx + r},${cy - r} ${cx + r},${cy + r} ${cx - r},${cy + r}`
    return { shape, filled, color: `hsl(${hue}, 60%, ${35 + (byte % 4) * 10}%)`, points, cx, cy, r }
  })
}

// --- ring: four-segment donut ---
export const RING_CIRCUMFERENCE = 2 * Math.PI * 14
export interface RingSegment { dash: string; offset: string; color: string }

export function ringSegments(hex: string): RingSegment[] {
  const values = [0, 1, 2, 3].map(i => hexByte(hex, i))
  const total = values.reduce((a, b) => a + b, 0)
  let start = 0
  return values.map((value, i) => {
    const part = total > 0 ? value / total : 0.25
    const segment = {
      dash: `${part * RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE - part * RING_CIRCUMFERENCE}`,
      offset: `${-start * RING_CIRCUMFERENCE + RING_CIRCUMFERENCE / 4}`,
      color: `hsl(${(hexByte(hex, i + 4) * 360) / 256}, 55%, 50%)`,
    }
    start += part
    return segment
  })
}

// --- emoji: one of a fixed pool ---
const EMOJI = [
  '🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯',
  '🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🦆','🦅',
  '🦉','🐺','🐗','🐴','🦄','🐝','🐛','🦋','🐌','🐞',
  '🐙','🦀','🐡','🐠','🐟','🐬','🐳','🦈','🐊','🐘',
  '🦏','🦛','🐪','🦒','🦘','🦬','🐃','🦌','🐕','🐈',
  '🌵','🌲','🌴','🍄','🌸','🌻','🌺','🍀','🍁','🍂',
  '🍎','🍊','🍋','🍇','🍉','🍓','🍒','🥝','🥥','🌶',
  '⚡','🔥','💧','❄️','🌈','⭐','🌙','☀️','🌊','💎',
  '🎲','🎯','🏀','⚽','🎸','🎺','🥁','🎨','🧩','🔮',
  '🚀','✈️','⛵','🏔','🌋','🗿','💡','🔑','🛡','⚓',
]
export const emojiFor = (hex: string): string => EMOJI[checksum(hex) % EMOJI.length]
