import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import vm from 'node:vm'
import ts from 'typescript'
import { ref } from 'vue'
import { validateQrlAddress } from '../src/renderer/utils/latch/address.js'
const address = 'Q' + 'ab'.repeat(64)
async function fixture(permission = Promise.resolve()) {
  let unmount, camera, stopped = 0, cleared = 0
  const emitted = []
  class Camera {
    constructor() { camera = this }
    async start() { await permission; this.isScanning = true }
    async stop() { this.isScanning = false; stopped++ }
    clear() { cleared++ }
  }
  const source = await fs.readFile(new URL('../src/renderer/components/PublicAddressScanner.vue', import.meta.url),'utf8')
  const script = source.split('<script setup lang="ts">')[1].split('</script>')[0].replace(/^import .*\n/gm,'')
  const js = ts.transpileModule(script, {compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText
  const api = vm.runInNewContext(js + '\n;({start,stop,accept,error,active})', {
    ref, crypto, Html5Qrcode: Camera, validateQrlAddress,
    onBeforeUnmount: fn => { unmount = fn }, defineEmits: () => (...args) => emitted.push(args),
  })
  return { api, emitted, unmount: () => unmount(), stats: () => ({stopped,cleared,camera}) }
}
test('public QR accepts a valid address after stopping camera and rejects secret/transaction/short/checksum data', async () => {
  const f = await fixture(); await f.api.start()
  for (const invalid of ['Q'+'ab'.repeat(20), address.toUpperCase(), 'word '.repeat(34), JSON.stringify({type:'qrl-unsigned-tx'})]) {
    await f.api.accept(invalid); assert.equal(f.emitted.length,0)
  }
  await f.api.accept(address)
  assert.deepEqual(f.emitted,[['scanned',address]])
  assert.equal(f.stats().stopped,1);assert.equal(f.stats().cleared,1)
  assert.equal(f.api.active.value,false)
})
test('camera permission resolving after unmount does not leak camera or emit an address', async () => {
  let resolve
  const f = await fixture(new Promise(r => {resolve=r}))
  const start=f.api.start();f.unmount();resolve();await start
  await new Promise(r=>setTimeout(r,0))
  assert.equal(f.stats().stopped,1);assert.equal(f.stats().cleared,1)
  await f.api.accept(address);assert.equal(f.emitted.length,0)
})
