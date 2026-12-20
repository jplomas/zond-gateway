import test from 'node:test'
import assert from 'node:assert/strict'
import { transactionRecipient, walletActivity } from '../src/renderer/helpers/transactionActivity.ts'
import { toChecksumQAddress } from '../src/renderer/helpers/address.ts'

const from = 'Q' + 'ab'.repeat(64)
const recipient = 'Q' + 'cd'.repeat(64)
const contract = 'Q' + 'ef'.repeat(64)

test('asset activity tracks the recipient while retaining the wire destination', () => {
  const tx = Object.freeze({ from, to: contract, asset: { destination: recipient } })
  const display = toChecksumQAddress(recipient)
  assert.notEqual(display, recipient)
  assert.equal(display.toLowerCase(), recipient.toLowerCase())
  assert.equal(transactionRecipient(tx), recipient)
  assert.deepEqual(walletActivity(tx, from), { direction: 'send', counterparty: recipient })
  assert.deepEqual(walletActivity(tx, display), { direction: 'receive', counterparty: from })
  assert.equal(walletActivity(tx, contract), null)
  assert.equal(tx.to, contract)
})

test('native activity uses the wire recipient and self-transfers remain sends', () => {
  const tx = { from, to: recipient }
  assert.equal(transactionRecipient(tx), recipient)
  assert.deepEqual(walletActivity(tx, from), { direction: 'send', counterparty: recipient })
  assert.deepEqual(walletActivity(tx, recipient), { direction: 'receive', counterparty: from })
  for (const self of [{ from, to: from }, { from, to: contract, asset: { destination: from } }])
    assert.deepEqual(walletActivity(self, from), { direction: 'send', counterparty: from })
})
