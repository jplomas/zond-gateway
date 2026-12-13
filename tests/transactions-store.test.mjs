import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import vm from 'node:vm'
import ts from 'typescript'
import { ref } from 'vue'

const HASH = `0x${'ab'.repeat(64)}`
const OTHER = `0x${'cd'.repeat(64)}`
const A = `Q${'11'.repeat(64)}`
const B = `Q${'22'.repeat(64)}`

// Loads the store with its two collaborators (RPC and network store) stubbed.
async function load({ receipt, chainId = '0xab', url = 'https://rpc.example.invalid', saved = [] } = {}) {
  const source = await fs.readFile(new URL('../src/renderer/stores/transactions.ts', import.meta.url), 'utf8')
  const script = source.replace(/^import .*\n/gm, '').replace(/export (type|interface)/g, '$1').replace('export const useTransactionsStore', 'const useTransactionsStore')
  const js = ts.transpileModule(script, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText
  const disk = new Map([['qrl-transactions', JSON.stringify(saved)]])
  const net = { url, chainId }
  const calls = []
  const io = { failWrites: false }
  const sandbox = {
    ref, console: { warn() {}, error() {} }, Date, Map, Set, Promise, BigInt, JSON,
    setTimeout: () => 0, clearTimeout: () => {},
    localStorage: { getItem: k => disk.get(k) ?? null, setItem: (k, v) => { if (io.failWrites) throw new Error('quota'); disk.set(k, v) } },
    defineStore: (_name, setup) => setup,
    useNetworkStore: () => ({ getApiUrl: () => net.url, chainId: net.chainId }),
    getTransactionReceipt: async (u, h) => { calls.push([u, h]); return typeof receipt === 'function' ? receipt(h) : receipt },
  }
  const store = vm.runInNewContext(`${js}\n;useTransactionsStore`, sandbox)()
  return { store, net, calls, io, status: h => store.transactions.value.find(t => t.hash === h)?.status }
}
const record = (over = {}) => ({ hash: HASH, from: A, to: B, amount: '1', status: 'pending', timestamp: Date.now(), chainId: '0xab', ...over })
const ok = (over = {}) => ({ status: '0x1', blockNumber: '0x10', transactionHash: HASH, ...over })

test('confirmed only on an explicit success receipt for the same hash', async () => {
  const t = await load({ receipt: ok() })
  t.store.add(record())
  await t.store.refresh(HASH)
  assert.equal(t.status(HASH), 'confirmed')
})

test('failed only on an explicit failure receipt for the same hash', async () => {
  const t = await load({ receipt: ok({ status: '0x0' }) })
  t.store.add(record())
  await t.store.refresh(HASH)
  assert.equal(t.status(HASH), 'failed')
})

test('anything else leaves the transaction pending', async () => {
  for (const receipt of [
    null, {}, { blockNumber: '0x10' }, ok({ status: undefined }), ok({ status: '0x2' }), ok({ status: '0x01' }), ok({ status: 1 }),
    ok({ transactionHash: OTHER }), ok({ transactionHash: undefined }), () => { throw new Error('offline') },
  ]) {
    const t = await load({ receipt })
    t.store.add(record())
    await t.store.refresh(HASH)
    assert.equal(t.status(HASH), 'pending', JSON.stringify(receipt))
  }
})

test('a transaction is never polled on an endpoint for another chain', async () => {
  const t = await load({ receipt: ok(), chainId: '0x1' })
  t.store.add(record())
  await t.store.refresh(HASH)
  assert.equal(t.status(HASH), 'pending')
  assert.equal(t.calls.length, 0)
  t.net.chainId = '171' // same chain, decimal form
  await t.store.refresh(HASH)
  assert.equal(t.status(HASH), 'confirmed')
})

test('an existing record is never overwritten by a second add with the same hash', async () => {
  const t = await load({ receipt: null })
  t.store.add(record({ amount: '1' }))
  t.store.add(record({ amount: '999', to: A }))
  assert.equal(t.store.transactions.value.length, 1)
  assert.equal(t.store.transactions.value[0].amount, '1')
})

test('pending-from-sender lookup and removal', async () => {
  const t = await load({ receipt: null })
  t.store.add(record())
  assert.equal(t.store.hasPendingFrom(A.toLowerCase().replace('q', 'Q'), 171), true)
  assert.equal(t.store.hasPendingFrom(A, '0x1'), false)
  assert.equal(t.store.hasPendingFrom(B, '0xab'), false)
  t.store.remove(HASH)
  assert.equal(t.store.transactions.value.length, 0)
})

test('a record that cannot be saved is not added, and can be added once saving works', async () => {
  const t = await load()
  t.io.failWrites = true
  assert.throws(() => t.store.add(record()), /quota/)
  assert.equal(t.store.transactions.value.length, 0)
  assert.equal(t.store.hasPendingFrom(A, '0xab'), false)
  t.io.failWrites = false
  t.store.add(record())
  assert.equal(t.status(HASH), 'pending')
})
