import test from 'node:test'
import assert from 'node:assert/strict'
import { applyBackup, BACKUP_KEYS, decryptBackup, describeBackup, encryptBackup, validateBackupData } from '../src/renderer/helpers/backupFile.ts'

const A = `Q${'11'.repeat(64)}`
const B = `Q${'22'.repeat(64)}`
const wallets = (list = [{ id: 'w1', name: 'Savings', address: A, balance: 5 }]) => JSON.stringify(list)
const payload = data => ({ exportedAt: '2026-12-11T00:00:00Z', appVersion: '0.0.2', data })
const good = () => payload({
  'qrl-wallets': wallets(),
  'qrl-settings': JSON.stringify({ showWalletQrCode: true, biometricEnabled: true }),
  'qrl-network-settings': JSON.stringify({ type: 'custom', endpoint: 'https://rpc.example.invalid/', chainId: '171' }),
  'qrl-transactions': JSON.stringify([{ hash: `0x${'ab'.repeat(64)}`, from: A, to: B, amount: '1.5', status: 'pending', timestamp: 1, chainId: '0xab' }]),
  'qrl-wallet-theme': 'dark',
})
// One encryption is reused: scrypt at the real work factor is slow by design.
const file = encryptBackup(good(), 'backup-password')
const clone = () => structuredClone(file)

test('a backup round-trips and comes back validated and normalised', () => {
  const out = decryptBackup(clone(), 'backup-password')
  assert.deepEqual(describeBackup(out.data), { wallets: 1, transactions: 1, endpoint: 'https://rpc.example.invalid' })
  assert.equal(JSON.parse(out.data['qrl-network-settings']).chainId, '0xab')
  assert.equal('biometricEnabled' in JSON.parse(out.data['qrl-settings']), false)
  assert.throws(() => decryptBackup(clone(), 'wrong-password'), /Incorrect password/)
})

test('the app password is never part of a backup or a restore', () => {
  assert.ok(!BACKUP_KEYS.includes('qrl-password-state'))
  const out = validateBackupData({ ...good().data, 'qrl-password-state': '{"hash":"x","salt":"y"}', other: 'z' })
  assert.deepEqual(Object.keys(out).sort(), [...BACKUP_KEYS].sort())
  const store = new Map([['qrl-password-state', 'KEEP'], ['qrl-wallets', 'old']])
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) }
  applyBackup({ ...good(), data: { ...good().data, 'qrl-password-state': '{"hash":"evil"}' } })
  assert.equal(store.get('qrl-password-state'), 'KEEP')
  assert.equal(JSON.parse(store.get('qrl-wallets'))[0].address, A)
})

test('file-supplied KDF parameters outside the bounds are refused before any work', () => {
  for (const change of [
    k => { k.n = 2 ** 30 }, k => { k.n = 2 }, k => { k.n = 262143 }, k => { k.n = '262144' }, k => { k.r = 1024 },
    k => { k.p = 64 }, k => { k.dklen = 16 }, k => { k.dklen = 64 }, k => { k.salt = '' }, k => { k.salt = 'zz'.repeat(32) },
  ]) {
    const f = clone(); change(f.Crypto.kdfparams)
    const started = Date.now()
    assert.throws(() => decryptBackup(f, 'backup-password'), /unsupported key-derivation|malformed/)
    assert.ok(Date.now() - started < 200)
  }
  for (const change of [
    f => { f.Crypto.mac = '' }, f => { f.Crypto.cipherparams.iv = '00' }, f => { f.Crypto.ciphertext = 5 },
    f => { f.Crypto.cipher = 'aes-256-gcm' }, f => { f.type = 'other' }, f => { f.version = 2 }, f => { delete f.Crypto.cipherparams },
  ]) { const f = clone(); change(f); assert.throws(() => decryptBackup(f, 'backup-password')) }
  assert.throws(() => decryptBackup(null, 'x'))
})

test('a tampered ciphertext fails the integrity check', () => {
  const f = clone()
  f.Crypto.ciphertext = (f.Crypto.ciphertext[0] === '0' ? '1' : '0') + f.Crypto.ciphertext.slice(1)
  assert.throws(() => decryptBackup(f, 'backup-password'), /Incorrect password/)
})

test('malformed backup JSON reports the key without retaining decrypted input', () => {
  assert.throws(() => validateBackupData({ 'qrl-wallets': 'private wallet data' }), err => {
    assert.equal(err.message, 'Backup contains invalid data (qrl-wallets)')
    assert.equal(err.cause, undefined)
    return true
  })
})

test('restored content that does not match the expected shape is rejected', () => {
  const bad = over => assert.throws(() => validateBackupData({ ...good().data, ...over }), /Backup/, JSON.stringify(over))
  bad({ 'qrl-wallets': '{"not":"a list"}' })
  bad({ 'qrl-wallets': wallets([{ id: 'w1', name: 'x', address: 'Q1234' }]) })
  bad({ 'qrl-wallets': wallets([{ id: 'w1', name: 'x', address: A }, { id: 'w2', name: 'y', address: A }]) })
  bad({ 'qrl-wallets': wallets([{ id: 'w1', name: { html: '<img>' }, address: A }]) })
  bad({ 'qrl-wallets': 'not json' })
  bad({ 'qrl-wallets': 42 })
  bad({ 'qrl-network-settings': JSON.stringify({ endpoint: 'file:///etc/passwd', chainId: '1' }) })
  bad({ 'qrl-network-settings': JSON.stringify({ endpoint: 'https://user:pw@example.invalid', chainId: '1' }) })
  bad({ 'qrl-network-settings': JSON.stringify({ endpoint: 'https://rpc.example.invalid', chainId: 'abc' }) })
  bad({ 'qrl-transactions': JSON.stringify([{ hash: 'nope', from: A, to: B, amount: '1', status: 'pending', timestamp: 1 }]) })
  bad({ 'qrl-transactions': JSON.stringify([{ hash: `0x${'ab'.repeat(64)}`, from: A, to: B, amount: '1', status: 'done', timestamp: 1 }]) })
  bad({ 'qrl-wallet-theme': '<script>' })
  assert.deepEqual(validateBackupData({}), {})
})

test('unknown wallet fields are dropped and derived fields rebuilt', () => {
  const out = validateBackupData({ 'qrl-wallets': wallets([{ id: 'w1', name: 'x', address: A.toLowerCase().replace('q', 'Q'), shortAddress: 'Qevil...', hexSeed: 'ff', balance: -5 }]) })
  const [w] = JSON.parse(out['qrl-wallets'])
  assert.deepEqual(Object.keys(w).sort(), ['address', 'balance', 'createdAt', 'id', 'lastBalanceUpdate', 'name', 'shortAddress', 'watchOnly'])
  assert.equal(w.shortAddress, `${A.slice(0, 6)}...${A.slice(-6)}`)
  assert.equal(w.balance, 0)
})

test('a backup without a custom network restores to the default network', async () => {
  const { validateBackupData, describeBackup } = await import('../src/renderer/helpers/backupFile.ts')
  const { TESTNET } = await import('../src/renderer/helpers/network-config.ts')
  for (const saved of [{ type: 'testnet' }, {}]) {
    const data = validateBackupData({ 'qrl-network-settings': JSON.stringify(saved) })
    assert.equal(JSON.parse(data['qrl-network-settings']).type, 'testnet')
    assert.equal(describeBackup(data).endpoint, TESTNET.endpoint)
  }
  const kept = validateBackupData({ 'qrl-network-settings': JSON.stringify({ type: 'testnet', endpoint: 'https://rpc.example.invalid', chainId: '171' }) })
  assert.deepEqual(JSON.parse(kept['qrl-network-settings']), { type: 'testnet', endpoint: 'https://rpc.example.invalid', chainId: '0xab', isDebugMode: false, lastNetworkCheck: 0 })
  assert.equal(describeBackup(kept).endpoint, TESTNET.endpoint)
})

test('a wallet keeps its last used signer, and an unknown one is dropped', () => {
  const data = validateBackupData({
    'qrl-wallets': wallets([
      { id: 'w1', name: 'Savings', address: A, balance: 5, lastSigner: 'file' },
      { id: 'w2', name: 'Other', address: B, balance: 0, lastSigner: 'ledger' },
    ]),
  })
  const [first, second] = JSON.parse(data['qrl-wallets'])
  assert.equal(first.lastSigner, 'file')
  assert.equal('lastSigner' in second, false)
})

test('two wallets sharing an ID are rejected', () => {
  assert.throws(
    () => validateBackupData({ 'qrl-wallets': wallets([
      { id: 'w1', name: 'Savings', address: A, balance: 5 },
      { id: 'w1', name: 'Other', address: B, balance: 0 },
    ]) }),
    /duplicate ID/
  )
})

test('network settings restore to what the network store would load directly', async () => {
  const { describeBackup } = await import('../src/renderer/helpers/backupFile.ts')
  const restore = saved => {
    const data = validateBackupData({ 'qrl-network-settings': JSON.stringify(saved) })
    return { ...JSON.parse(data['qrl-network-settings']), active: describeBackup(data).endpoint }
  }
  // An empty custom selection stays custom and unconfigured, never Testnet.
  assert.deepEqual(restore({ type: 'custom', endpoint: '', chainId: '' }),
    { type: 'custom', endpoint: '', chainId: '', isDebugMode: false, lastNetworkCheck: 0, active: '' })
  // A saved Mainnet choice activates nothing, whatever fields came with it.
  assert.deepEqual(restore({ type: 'mainnet', endpoint: 'https://rpc.example.invalid', chainId: '171' }),
    { type: 'custom', endpoint: '', chainId: '', isDebugMode: false, lastNetworkCheck: 0, active: '' })
  // Testnet with an unfinished custom draft is a state the app saves: it restores.
  const draft = restore({ type: 'testnet', endpoint: 'https://rpc.example.invalid', chainId: '' })
  assert.equal(draft.type, 'testnet')
  assert.equal(draft.endpoint, 'https://rpc.example.invalid')
  assert.equal(draft.chainId, '')
  // An unfinished custom network is kept, and is not active.
  assert.equal(restore({ type: 'custom', endpoint: 'https://rpc.example.invalid', chainId: '' }).active, '')
  // A draft is never kept malformed, selected or not.
  for (const saved of [
    { type: 'testnet', endpoint: 'file:///etc/passwd', chainId: '' },
    { type: 'custom', endpoint: '', chainId: 'abc' },
    { type: 'testnet', endpoint: 42 },
  ]) assert.throws(() => validateBackupData({ 'qrl-network-settings': JSON.stringify(saved) }), /Backup/)
})

test('asset contracts and history survive restore, dropping untrusted extra fields', () => {
  const data = good().data
  const asset = { chain: '0xab', kind: 'QRC-20', contract: B }
  const summary = { description: 'QRC-20 5', destination: A }
  const wallet = { id: 'one', name: 'Test', address: A, assets: [{ ...asset, extra: true }] }
  data['qrl-wallets'] = wallets([wallet])
  data['qrl-transactions'] = JSON.stringify([{ ...JSON.parse(data['qrl-transactions'])[0], asset: summary }])
  const restored = validateBackupData(data)
  assert.deepEqual(JSON.parse(restored['qrl-wallets'])[0].assets, [asset])
  assert.deepEqual(JSON.parse(restored['qrl-transactions'])[0].asset, summary)
  wallet.assets[0].contract = 'bad'
  assert.throws(() => validateBackupData({ 'qrl-wallets': wallets([wallet]) }))
})
