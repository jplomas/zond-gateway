import test from 'node:test'
import assert from 'node:assert/strict'
import { formatShorAsQrl, hexToBigInt, nshorToShor, qrlToShor, shorToNshor } from '../src/renderer/helpers/units.ts'

test('QRL amounts convert exactly, without floating point', () => {
  assert.equal(qrlToShor('1'), 10n ** 18n)
  assert.equal(qrlToShor('0.000000000000000001'), 1n)
  assert.equal(qrlToShor('123456789.123456789123456789'), 123456789123456789123456789n)
  assert.equal(qrlToShor('0.1') + qrlToShor('0.2'), qrlToShor('0.3'))
  assert.equal(qrlToShor(''), 0n)
  for (const bad of ['1e3', '-1', '0x10', '1,5', '1.2.3', ' ', '0.0000000000000000001', 'abc', '.']) {
    if (bad.trim() === '') continue
    assert.throws(() => qrlToShor(bad), Error, bad)
  }
})

test('formatting round-trips every valid amount', () => {
  for (const text of ['0', '1', '0.5', '10.000000000000000001', '999999999999.999999999999999999', '0.000000021']) {
    assert.equal(formatShorAsQrl(qrlToShor(text)), text)
  }
  let x = 1n
  for (let i = 0; i < 200; i++) {
    x = (x * 6364136223846793005n + 1442695040888963407n) % (1n << 96n)
    assert.equal(qrlToShor(formatShorAsQrl(x)), x)
    assert.equal(shorToNshor(nshorToShor(x)), x)
  }
  assert.equal(formatShorAsQrl(-1n), '-0.000000000000000001')
})

test('Shor fees convert exactly', () => {
  assert.equal(shorToNshor('1'), 1_000_000_000n)
  assert.equal(shorToNshor('0.000000001'), 1n)
  assert.throws(() => shorToNshor('0.0000000001'))
  assert.equal(nshorToShor(1_500_000_000n), '1.5')
})

test('RPC quantities are decoded strictly: a missing value is never zero', () => {
  assert.equal(hexToBigInt('0x0'), 0n)
  assert.equal(hexToBigInt('0x5208'), 21000n)
  assert.equal(hexToBigInt('0xFF'), 255n)
  for (const bad of [null, undefined, '', '0x', '5208', '0x00', '0x05', '0xzz', 21000, {}, `0x1${'0'.repeat(64)}`, '-0x1', ' 0x1']) {
    assert.throws(() => hexToBigInt(bad, 'nonce'), /invalid nonce/, String(bad))
  }
})
