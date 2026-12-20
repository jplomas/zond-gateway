import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultAbiCoder as abi } from '@theqrl/abi'
import { decodeResult, encodeCall, formatUnits, inspectAsset, nftMetadata, remoteUrl, namehash, parseUnits, resolveName, transfer } from '../src/renderer/helpers/contracts.ts'

const owner = 'Q' + '11'.repeat(64)
const recipient = 'Q' + '22'.repeat(64)
const contract = 'Q' + '33'.repeat(64)
const word = n => n.toString(16).padStart(128, '0')
const token = { kind: 'QRC-20', contract, decimals: 6, balance: 123456789n, symbol: 'VMC' }

test('Hyperion selectors, full 64-byte addresses and uint256 arguments', () => {
  assert.equal(encodeCall('balanceOf(address)', [owner]), '0xc8dde194' + owner.slice(1))
  const coins = transfer(token, owner, recipient, '1.23')
  assert.equal(coins.data, '0xc230b8c8' + recipient.slice(1) + word(1230000))
  assert.equal(coins.destination, recipient)
  const nft = { ...token, kind: 'QRC-721', decimals: 0 }
  for (const id of [0n, 42n, (1n << 256n) - 1n]) {
    assert.equal(transfer(nft, owner, recipient, String(id)).data,
      '0x9d09c710' + owner.slice(1) + recipient.slice(1) + word(id))
  }
})

test('exact decimal conversion and invalid transfer inputs', () => {
  for (const places of [0, 1, 18, 255]) {
    const value = (1n << 256n) - 1n
    assert.equal(parseUnits(formatUnits(value, places), places), value)
  }
  for (const input of ['-1', '0', '1e2', '1.0000001', '123.456790', '1.', ' 1', '00', ''])
    assert.throws(() => transfer(token, owner, recipient, input))
  assert.throws(() => parseUnits(String(1n << 256n), 0))
  assert.throws(() => transfer(token, owner, 'Q' + '00'.repeat(64), '1'))
  assert.throws(() => transfer(token, owner, '0x1234', '1'))
})

test('asset discovery reads metadata and rejects malformed or unsupported responses', async () => {
  const data = {
    '0x6061f3fa': abi.encode(['string'], ['VM Coin']),
    '0x2e936c3e': abi.encode(['string'], ['VMC']),
    '0x8f4754a3': '0x' + word(6),
    ['0xc8dde194' + owner.slice(1)]: '0x' + word(token.balance),
  }
  const read = async (to, call) => { assert.equal(to, contract); return data[call] }
  assert.deepEqual(await inspectAsset(read, contract, token.kind, owner), { ...token, name: 'VM Coin', enumerable: false })
  await assert.rejects(inspectAsset(async () => '0x' + word(0), contract, 'QRC-721', owner), /support/)
  for (const raw of ['0x', null, '0x01', '0x' + word(256), '0x' + word(1) + word(0)])
    assert.throws(() => decodeResult('uint8', raw))
  assert.throws(() => decodeResult('bool', '0x' + word(2)))
})

test('QRNS resolves through the chosen registry and rejects empty records', async () => {
  assert.equal(namehash('Alice.QRL'), '0xefe3586aa9a851831a32d38044822af21cc5380e38f05cdc0dd562b4cfada103')
  for (const name of ['.qrl', 'a..qrl', 'a.eth', 'a-.qrl', 'а.qrl']) assert.throws(() => namehash(name))
  const read = async (to, data) => {
    if (to === contract) return '0x' + owner.slice(1)
    assert.equal(to, owner)
    assert.ok(data.startsWith('0x7714d97b'))
    return '0x' + recipient.slice(1)
  }
  assert.equal(await resolveName(read, contract, 'alice.qrl'), recipient)
  await assert.rejects(resolveName(async () => '0x' + word(0), contract, 'alice.qrl'), /no resolver/)
})

test('NFT metadata keeps text and traits but never loads remote or active content', () => {
  const uri = 'data:application/json;base64,' + btoa(JSON.stringify({
    name: 'Sunset', image: 'https://example.invalid/tracker', description: {},
    attributes: [null, { trait_type: 'Hue', value: 42 }, { trait_type: 'Bad', value: {} }],
  }))
  assert.deepEqual(nftMetadata('42', uri), { id: '42', uri, title: 'Sunset', remoteImage: 'https://example.invalid/tracker', attributes: ['Hue · 42'] })
  assert.equal(nftMetadata('42', 'data:application/json,{"image":"data:image/svg+xml;base64,AAAA"}').image, undefined)
  assert.equal(nftMetadata('0', 'data:application/json,%xx').id, '0')
})

test('remote artwork stays separate from renderable data and resolves relative to metadata', () => {
  const uri = 'https://metadata.example.org/collection/1.json'
  const item = nftMetadata('1', uri, JSON.stringify({ name: 'One', image: '../one.png' }))
  assert.equal(item.remoteImage, 'https://metadata.example.org/one.png')
  assert.equal(item.image, undefined)
  const cid = 'bafy' + 'a'.repeat(55)
  assert.equal(remoteUrl('ipfs://' + cid + '/1'), 'https://ipfs.io/ipfs/' + cid + '/1')
  for (const input of ['http://test.example', 'file:///tmp/test', 'javascript:alert(1)', 'https://u:p@host.test', 'ipfs://bad'])
    assert.equal(remoteUrl(input), undefined)
})
