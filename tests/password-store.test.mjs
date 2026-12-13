import test from 'node:test'
import assert from 'node:assert/strict'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex } from '@noble/hashes/utils.js'
import { createPinia, setActivePinia } from 'pinia'

const KEY = 'qrl-password-state'
let disk = new Map()
globalThis.localStorage = {
  getItem: k => (disk.has(k) ? disk.get(k) : null),
  setItem: (k, v) => disk.set(k, String(v)),
  removeItem: k => disk.delete(k),
}
const { usePasswordStore, lockoutSeconds } = await import('../src/renderer/stores/password.ts')
// A fresh store over the current disk contents, as after an application restart.
const restart = () => { setActivePinia(createPinia()); return usePasswordStore() }
const saved = () => JSON.parse(disk.get(KEY))

test('the verifier is a salted scrypt hash and never contains the password', () => {
  disk = new Map()
  const store = restart()
  store.setPassword('correct horse battery')
  const state = saved()
  assert.equal(state.v, 2)
  assert.equal(state.n, 32768)
  assert.match(state.salt, /^[0-9a-f]{32}$/)
  assert.match(state.hash, /^[0-9a-f]{64}$/)
  assert.ok(!disk.get(KEY).includes('correct horse'))
  assert.notEqual(state.hash, bytesToHex(sha256(new TextEncoder().encode('correct horse battery' + state.salt))))
  store.setPassword('correct horse battery')
  assert.notEqual(saved().salt, state.salt)
})

test('a restart always starts locked, whatever local storage says', () => {
  disk = new Map()
  restart().setPassword('pw-one-two-three')
  disk.set(KEY, JSON.stringify({ ...saved(), lockedUntil: null, unlocked: true }))
  const store = restart()
  assert.equal(store.isLocked, true)
  assert.equal(store.unlockWallet('wrong'), false)
  assert.equal(store.isLocked, true)
  assert.equal(store.unlockWallet('pw-one-two-three'), true)
  assert.equal(store.isLocked, false)
  store.lockWallet()
  assert.equal(store.isLocked, true)
})

test('failed attempts are persisted and the lockout survives a restart', () => {
  disk = new Map()
  restart().setPassword('pw-one-two-three')
  let store = restart()
  assert.equal(store.unlockWallet('a'), false)
  assert.equal(store.unlockWallet('b'), false)
  assert.equal(saved().attempts, 2)
  store = restart() // quitting does not reset the count
  assert.equal(store.unlockWallet('c'), false)
  assert.equal(saved().attempts, 3)
  assert.ok(store.remainingSeconds() > 25 && store.remainingSeconds() <= 30)
  store = restart()
  assert.ok(store.remainingSeconds() > 25)
  // The correct password is refused during the lockout, and is not counted.
  assert.equal(store.unlockWallet('pw-one-two-three'), false)
  assert.equal(store.isLocked, true)
  assert.equal(saved().attempts, 3)
})

test('an expired lockout does not unlock: the password is still required', () => {
  disk = new Map()
  restart().setPassword('pw-one-two-three')
  disk.set(KEY, JSON.stringify({ ...saved(), attempts: 3, retryAfter: Date.now() - 1000 }))
  const store = restart()
  assert.equal(store.remainingSeconds(), 0)
  assert.equal(store.isLocked, true)
  assert.equal(store.unlockWallet('nope'), false)
  assert.equal(saved().attempts, 4)
  assert.ok(store.remainingSeconds() > 55) // escalated to 60 s
})

test('the lockout escalates and is capped', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 9, 10, 50].map(lockoutSeconds), [0, 0, 0, 30, 60, 120, 240, 1920, 3600, 3600])
  disk = new Map()
  restart().setPassword('pw-one-two-three')
  disk.set(KEY, JSON.stringify({ ...saved(), attempts: 9, retryAfter: Date.now() + 10 ** 12 }))
  assert.ok(restart().remainingSeconds() <= 3600) // a far-future time cannot lock the user out for good
})

test('a pre-upgrade SHA-256 record still unlocks and is upgraded to scrypt', () => {
  disk = new Map()
  const salt = 'k3j2h1g0f9e8'
  const hash = bytesToHex(sha256(new TextEncoder().encode('old-password' + salt)))
  disk.set(KEY, JSON.stringify({ hash, salt, attempts: 0, lockedUntil: Number.MAX_SAFE_INTEGER }))
  const store = restart()
  assert.equal(store.hasPassword && store.isLocked, true)
  assert.equal(store.unlockWallet('old-password'), true)
  assert.equal(saved().v, 2)
  assert.notEqual(saved().hash, hash)
  assert.equal(restart().validatePassword('old-password'), true)
})

test('clearing removes the record', () => {
  disk = new Map()
  const store = restart()
  store.setPassword('pw-one-two-three')
  store.clearPassword()
  assert.equal(disk.has(KEY), false)
  assert.equal(store.hasPassword || store.isLocked, false)
})
