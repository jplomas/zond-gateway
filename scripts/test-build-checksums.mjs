import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
const root = resolve(import.meta.dirname, '..')
const directory = resolve(root, 'dist/test-builds')
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const info = {
  sourceRevision: git('rev-parse', 'HEAD'),
  uncommittedChanges: git('status', '--porcelain').length > 0,
  nodeVersion: process.version,
  electronVersion: JSON.parse(await readFile(resolve(root, 'node_modules/electron/package.json'), 'utf8')).version,
  purpose: 'Unnotarized/unsigned test packages; not a production release',
}
await writeFile(resolve(directory, 'BUILD-INFO.json'), JSON.stringify(info, null, 2) + '\n')
const names = (await readdir(directory)).filter(name => /\.(zip|dmg|tar\.gz|AppImage|deb|exe)$/.test(name)).sort()
if (!names.length) throw Error('No test packages found')
const lines = []
for (const name of [...names, 'BUILD-INFO.json']) {
  const data = await readFile(resolve(directory, name))
  lines.push(`${createHash('sha256').update(data).digest('hex')}  ${name}`)
}
await writeFile(resolve(directory, 'SHA256SUMS.txt'), lines.join('\n') + '\n')
console.log(`Checksummed ${names.length} test packages and recorded source/build information.`)
