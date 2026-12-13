import test from 'node:test'
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { MLDSA87 } from '@theqrl/wallet.js'
import { signTransaction, TransactionFactory } from '@theqrl/web3-qrl-accounts'
import { validateUnsignedTx, verifySignedReply } from '../src/renderer/utils/latch/protocol.js'

const decode = raw => TransactionFactory.fromSerializedData(Uint8Array.from(Buffer.from(raw.slice(2), 'hex')))
const signer = MLDSA87.newWallet()
const other = MLDSA87.newWallet()
const tx = (over = {}) => ({
  from: signer.getAddressStr(), to: `Q${'22'.repeat(64)}`, value: '0xde0b6b3a7640000', type: '0x2', chainId: '0x7e7e',
  nonce: '0x5', gasLimit: '0x5208', maxFeePerGas: '0x77359400', maxPriorityFeePerGas: '0x3b9aca00', ...over,
})
const request = (over = {}, operation = 'transfer') => ({ type: 'qrl-unsigned-tx', version: 1, operation, tx: tx(over) })
// What a signer device would return for `req`, signed by `wallet`.
const replyFor = async (req, wallet = signer) => {
  const { toSign } = validateUnsignedTx(req, { address: req.tx.from, addressHexLength: 128, chainIds: new Set([BigInt(req.tx.chainId)]) })
  const signed = await signTransaction(TransactionFactory.fromTxData(toSign), wallet.getHexExtendedSeed())
  return { type: 'qrl-signed-tx', version: 1, rawTransaction: signed.rawTransaction }
}
const expected = request()
const honest = await replyFor(expected)

test('the honest reply for the retained request is accepted', () => {
  assert.equal(verifySignedReply(honest, expected, decode), honest.rawTransaction)
})

// A signer device that signs something other than what was asked: every
// signed field is compared with the request retained on the desktop.
for (const [field, over] of [
  ['to', { to: `Q${'33'.repeat(64)}` }],
  ['value', { value: '0xde0b6b3a7640001' }],
  ['nonce', { nonce: '0x6' }],
  ['gasLimit', { gasLimit: '0x5209' }],
  ['maxFeePerGas', { maxFeePerGas: '0x77359401' }],
  ['maxPriorityFeePerGas', { maxPriorityFeePerGas: '0x3b9aca01' }],
  ['chainId', { chainId: '0x7e7f' }],
]) {
  test(`a reply that differs in ${field} is rejected`, async () => {
    const forged = await replyFor(request(over))
    assert.throws(() => verifySignedReply(forged, expected, decode), new RegExp(field))
  })
}

test('a reply carrying contract data for a plain transfer is rejected', async () => {
  const forged = await replyFor(request({ data: '0xa9059cbb', gasLimit: '0x7530' }, 'call'))
  assert.throws(() => verifySignedReply(forged, expected, decode), /data/)
})

test('a deployment returned for a transfer is rejected', async () => {
  const deploy = request({ data: '0x6000', to: null, gasLimit: '0x186a0' }, 'deploy')
  const forged = await replyFor(deploy)
  assert.throws(() => verifySignedReply(forged, expected, decode), /to/)
})

test('the right transaction signed by a different account is rejected', async () => {
  const signedByOther = await signTransaction(
    TransactionFactory.fromTxData(validateUnsignedTx(expected, { address: expected.tx.from, addressHexLength: 128, chainIds: new Set([0x7e7en]) }).toSign),
    other.getHexExtendedSeed())
  assert.throws(() => verifySignedReply({ ...honest, rawTransaction: signedByOther.rawTransaction }, expected, decode), /sender/)
})

test('a corrupted signature is rejected', () => {
  const raw = honest.rawTransaction
  const flipped = raw.slice(0, -2) + (raw.endsWith('00') ? '01' : '00')
  assert.throws(() => verifySignedReply({ ...honest, rawTransaction: flipped }, expected, decode))
})

test('malformed envelopes are rejected before any decoding', () => {
  const never = () => { throw new Error('decode must not be called') }
  for (const msg of [
    null, {}, { ...honest, type: 'qrl-unsigned-tx' }, { ...honest, version: 2 }, { ...honest, extra: 1 },
    { ...honest, rawTransaction: 5 }, { ...honest, rawTransaction: '0x01ff' }, { ...honest, rawTransaction: honest.rawTransaction.toUpperCase() },
    { ...honest, rawTransaction: `0x02${'00'.repeat(120000)}` }, { ...honest, rawTransaction: `${honest.rawTransaction}0` },
  ]) assert.throws(() => verifySignedReply(msg, expected, never), /Not a matching|Invalid signed/)
})
