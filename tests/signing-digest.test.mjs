import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { Buffer } from 'node:buffer'
import { keccak_512 } from '@noble/hashes/sha3.js'
import { MLDSA87 } from '@theqrl/wallet.js'
import { signTransaction, TransactionFactory } from '@theqrl/web3-qrl-accounts'
import { validateUnsignedTx, verifySignedReply } from '../src/renderer/utils/latch/protocol.js'

const hex = bytes => '0x' + Buffer.from(bytes).toString('hex')
const decode = raw => TransactionFactory.fromSerializedData(Uint8Array.from(Buffer.from(raw.slice(2), 'hex')))
const request = from => ({
  type: 'qrl-unsigned-tx',
  version: 1,
  operation: 'transfer',
  tx: {
    from,
    to: 'Q' + '22'.repeat(64),
    value: '0x1',
    type: '0x2',
    chainId: '0x7e7e',
    nonce: '0x0',
    gasLimit: '0x5208',
    maxFeePerGas: '0x2',
    maxPriorityFeePerGas: '0x1',
  },
})
const sign = async () => {
  const wallet = MLDSA87.newWallet()
  const unsigned = request(wallet.getAddressStr())
  const { toSign } = validateUnsignedTx(unsigned, {
    address: unsigned.tx.from,
    addressHexLength: 128,
    chainIds: new Set([0x7e7en]),
  })
  const signed = await signTransaction(TransactionFactory.fromTxData(toSign), wallet.getHexExtendedSeed())
  return { unsigned, signed }
}

// go-qrl verifies signatures over the 64-byte Keccak-512 digest. Hash with a
// library independent of the signer, so a digest change in a dependency update
// fails here rather than at the node or when checking a Latch reply.
test('signing digest and transaction hash are Keccak-512', async () => {
  const { signed } = await sign()
  const tx = decode(signed.rawTransaction)
  const preimage = tx.getMessageToSign(tx.descriptor, tx.extraParams, false)
  assert.equal(signed.messageHash, hex(keccak_512(preimage)))
  assert.equal(signed.transactionHash, hex(keccak_512(Buffer.from(signed.rawTransaction.slice(2), 'hex'))))
  assert.equal(tx.getMessageToVerifySignature().length, 64)
  assert.equal(tx.verifySignature(), true)
})

// The fixture was signed by @theqrl/web3-qrl-accounts 6.0.0, the version Latch
// uses. A library that still verifies over Keccak-256 rejects it.
test('a Latch reply signed over the Keccak-512 digest is accepted, and a changed field is not', async () => {
  const { request: unsigned, reply } = JSON.parse(await fs.readFile(new URL('./fixtures/keccak512-signed-reply.json', import.meta.url), 'utf8'))
  assert.equal(verifySignedReply(reply, unsigned, decode), reply.rawTransaction)
  assert.throws(() => verifySignedReply(reply, { ...unsigned, tx: { ...unsigned.tx, value: '0x2' } }, decode), /value/)
})
