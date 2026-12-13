// Fails when the pinned Electron major is no longer one of the three newest
// (the lines Electron supports with security fixes).
import { readFile } from 'node:fs/promises'

const SUPPORTED_MAJORS = 3
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
const pinned = pkg.devDependencies.electron
if (!/^\d+\.\d+\.\d+$/.test(pinned)) throw new Error(`electron must be pinned to an exact version, found "${pinned}"`)

const res = await fetch('https://registry.npmjs.org/electron/latest', { signal: AbortSignal.timeout(20_000) })
if (!res.ok) throw new Error(`npm registry returned HTTP ${res.status}`)
const latest = (await res.json()).version
const [pinnedMajor, latestMajor] = [pinned, latest].map(v => Number(v.split('.')[0]))
const oldestSupported = latestMajor - (SUPPORTED_MAJORS - 1)

console.log(`electron pinned ${pinned}; latest ${latest}; supported majors ${oldestSupported}-${latestMajor}`)
if (pinnedMajor < oldestSupported) {
  console.error(`Electron ${pinnedMajor} is end-of-life. Upgrade to ${oldestSupported} or newer.`)
  process.exit(1)
}
