import test from 'node:test'
import assert from 'node:assert/strict'
import { isPublicAddress, mediaUrl, rasterType } from '../src/main/nftFetch.ts'

test('media is scoped to an exact HTTPS host on the standard port', () => {
  assert.equal(mediaUrl('https://ART.example.org:443/image.png').hostname, 'art.example.org')
  for (const input of ['http://example.org', 'file:///etc/passwd', 'https://localhost',
    'https://user@example.org/', 'https://example.org:8443', 'https://0x7f000001/',
    'https://[::1]/', 'https://art.local', 'https://example.org./', 'https://example.org/' + 'a'.repeat(4096)])
    assert.throws(() => mediaUrl(input))
})

test('only public IPv4 destinations are eligible after DNS resolution', () => {
  assert.equal(isPublicAddress('8.8.8.8'), true)
  for (const address of ['0.0.0.0', '10.0.0.1', '127.0.0.1', '100.64.0.2', '169.254.169.254',
    '172.31.0.1', '192.168.64.1', '198.18.0.1', '239.1.1.1', '255.255.255.255', '::ffff:127.0.0.1', '::1'])
    assert.equal(isPublicAddress(address), false, address)
})

test('image type comes from raster signatures, never HTML or SVG', () => {
  assert.equal(rasterType(Buffer.from('89504e470d0a1a0a', 'hex')), 'image/png')
  assert.equal(rasterType(Buffer.from('GIF89a')), 'image/gif')
  assert.equal(rasterType(Buffer.from('RIFF1234WEBP')), 'image/webp')
  assert.equal(rasterType(Buffer.from('ffd8ff', 'hex')), 'image/jpeg')
  for (const value of ['<svg>', '<html>', '', 'GIF89']) assert.throws(() => rasterType(Buffer.from(value)))
})
