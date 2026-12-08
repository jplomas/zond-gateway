import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { builtinModules } from 'node:module'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const source = resolve(root, 'node_modules/.dev')
const output = resolve(root, 'dist/test-app')
const pkg = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'))
const allowed = new Set(['electron', ...builtinModules, ...builtinModules.map(name => `node:${name}`)])
// Main/preload are bundled except for Electron and Node built-ins. Refuse new
// external runtime dependencies rather than silently shipping an incomplete app.
async function check(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) await check(path)
    else if (entry.name.endsWith('.js')) {
      const code = await readFile(path, 'utf8')
      for (const match of code.matchAll(/(?:require|import)\(\s*(['"])([^'"]+)\1\s*\)/g)) {
        if (!allowed.has(match[2])) throw Error(`Unstaged runtime dependency: ${match[2]}`)
      }
    }
  }
}
await check(resolve(source, 'main'))
await check(resolve(source, 'preload'))
await rm(output, { recursive: true, force: true })
await mkdir(output, { recursive: true })
for (const directory of ['main', 'preload', 'renderer']) {
  await cp(resolve(source, directory), resolve(output, directory), { recursive: true })
}
await writeFile(resolve(output, 'package.json'), JSON.stringify({
  name: pkg.name, version: pkg.version, description: pkg.description,
  author: pkg.author, license: pkg.license, main: './main/index.js',
}, null, 2) + '\n')
console.log('Staged the compiled test app; runtime imports are Electron/Node built-ins.')
