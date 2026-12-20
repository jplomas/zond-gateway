import test from 'node:test'
import assert from 'node:assert/strict'
import { MLDSA87 } from '@theqrl/wallet.js'
import { TransactionFactory } from '@theqrl/web3-qrl-accounts'
import { addressOfSeed, buildDraft, signDraft, txHashFromRaw, HIGH_FEE_NSHOR } from '../src/renderer/helpers/sendDraft.ts'

const lower = wallet => wallet.getAddressStr().toLowerCase().replace(/^q/, 'Q')
const A = MLDSA87.newWallet()
const B = MLDSA87.newWallet()
const QRL = 10n ** 18n
const base = (over = {}) => ({
  operation: 'transfer', from: lower(B), fromName: 'B', to: `Q${'22'.repeat(64)}`, toName: null, toUnchecksummed: false,
  data: '0x', valueShor: 10n * QRL, chainId: '0x7e7e', endpoint: 'https://rpc.example.invalid', nonce: 0n,
  baseFee: 1_000_000_000n, tip: 1_000_000_000n, gas: 21_000n, maxFeePerGas: 3_000_000_000n, balance: 100n * QRL,
  hasPendingFromSender: false, ...over,
})
const decode = raw => TransactionFactory.fromSerializedData(Uint8Array.from(Buffer.from(raw.slice(2), 'hex')))

test('the displayed amount and fee are derived from the signed fields', () => {
  const d = buildDraft(base())
  assert.equal(d.amountQrl, '10')
  assert.equal(BigInt(d.txData.value), 10n * QRL)
  assert.equal(d.maxFeeShor, 21_000n * 3_000_000_000n)
  assert.equal(d.maxFeeQrl, '0.000063')
  assert.equal(BigInt(d.txData.gasLimit) * BigInt(d.txData.maxFeePerGas), d.maxFeeShor)
  assert.deepEqual([...d.warnings], [])
})

test('a draft is frozen: no field can be changed after review', () => {
  const d = buildDraft(base())
  assert.ok(Object.isFrozen(d) && Object.isFrozen(d.txData))
  assert.throws(() => { d.amountQrl = '1' }, TypeError)
  assert.throws(() => { d.txData.value = '0x1' }, TypeError)
  assert.throws(() => { d.from = lower(A) }, TypeError)
})

test('signing refuses a seed that does not control the reviewed sender', async () => {
  const d = buildDraft(base())
  await assert.rejects(signDraft(d, A.getHexExtendedSeed()), /not the sender/)
})

test('signing with the sender seed yields the reviewed transaction and its local hash', async () => {
  const d = buildDraft(base())
  const { rawTransaction, hash } = await signDraft(d, B.getHexExtendedSeed())
  const tx = decode(rawTransaction)
  assert.equal(String(tx.getSenderAddress()).toLowerCase(), d.from.toLowerCase())
  assert.ok(tx.verifySignature())
  assert.equal(tx.value, d.valueShor)
  assert.equal(tx.nonce, d.nonce)
  assert.equal(tx.gasLimit, d.gas)
  assert.equal(hash, txHashFromRaw(rawTransaction))
  assert.match(hash, /^0x[0-9a-f]{128}$/)
  assert.equal(addressOfSeed(B.getHexExtendedSeed()), d.from)
})

test('a deployment draft has no recipient and signs', async () => {
  const d = buildDraft(base({ operation: 'deploy', to: '', data: '0x6000', valueShor: 0n, gas: 60_000n }))
  assert.equal(d.txData.to, null)
  const { rawTransaction } = await signDraft(d, B.getHexExtendedSeed())
  assert.equal(decode(rawTransaction).to, undefined)
})

test('invalid drafts are rejected', () => {
  for (const over of [
    { from: 'Q1234' }, { to: 'Q1234' }, { to: '' }, { data: '0x00' }, { valueShor: 0n }, { valueShor: -1n },
    { gas: 20_999n }, { gas: 0n }, { maxFeePerGas: 1_999_999_999n }, { nonce: -1n }, { valueShor: 1n << 256n },
    { balance: 10n * QRL }, { operation: 'call', data: '0x' }, { operation: 'call', data: '0xZZ' },
    { operation: 'deploy', data: '0x60' }, { baseFee: 0n, tip: 0n, maxFeePerGas: 0n },
  ]) assert.throws(() => buildDraft(base(over)), Error, JSON.stringify(over, (_k, v) => typeof v === 'bigint' ? `${v}n` : v))
})

test('abnormal fees and unchecksummed unknown recipients must be acknowledged', () => {
  const high = buildDraft(base({ maxFeePerGas: HIGH_FEE_NSHOR / 21_000n + 1n }))
  assert.match(high.warnings[0], /unusually high/)
  const dust = buildDraft(base({ valueShor: 1n }))
  assert.match(dust.warnings[0], /larger than the amount/)
  const typed = buildDraft(base({ toUnchecksummed: true }))
  assert.match(typed.warnings[0], /without a checksum/)
  assert.equal(buildDraft(base({ toUnchecksummed: true, toName: 'Exchange' })).warnings.length, 0)
  assert.equal(buildDraft(base({ hasPendingFromSender: true })).notices.length, 1)
})

test('addresses are shown in checksummed form', () => {
  const d = buildDraft(base())
  assert.equal(d.fromChecksum.toLowerCase(), d.from.toLowerCase())
  assert.notEqual(d.fromChecksum, d.from)
})

test('asset review is immutable and scoped to this exact contract call', () => {
  const tx = base({ operation: 'call', data: '0xc230b8c8', valueShor: 0n })
  const asset = { contract: tx.to, sender: tx.from, chain: tx.chainId, endpoint: tx.endpoint,
    data: tx.data, description: 'QRC-20 1', destination: lower(A), unchecksummed: true }
  const draft = buildDraft({ ...tx, asset })
  assert.ok(Object.isFrozen(draft.asset))
  assert.match(draft.warnings.join(' '), /asset recipient/)
  for (const change of [{ data: '0x12' }, { from: lower(A) }, { to: lower(A) }, { valueShor: 1n },
    { endpoint: 'https://other.invalid' }, { chainId: '0x1' }])
    assert.throws(() => buildDraft({ ...tx, ...change, asset }), /does not match/)
})
