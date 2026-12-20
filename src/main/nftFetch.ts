import { lookup } from 'node:dns/promises'
import { get } from 'node:https'
import { BlockList, isIPv4, isIP } from 'node:net'
import type { MediaKind } from '../shared/bridge.ts'

const special = new BlockList()
for (const cidr of [
  '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16',
  '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24', '192.88.99.0/24', '192.168.0.0/16',
  '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/3',
]) {
  const [address, prefix] = cidr.split('/')
  special.addSubnet(address, Number(prefix))
}

export function isPublicAddress(address: string) {
  return isIPv4(address) && !special.check(address)
}

export function mediaUrl(input: string) {
  if (typeof input !== 'string' || input.length > 4096 || !/^https:\/\//i.test(input)) throw Error('HTTPS required')
  const url = new URL(input)
  if (url.username || url.password || url.port || isIP(url.hostname) ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(url.hostname) ||
      /\.(localhost|local|internal|home|lan|onion)$/.test(url.hostname)) throw Error('Invalid media host')
  return url
}

export function rasterType(bytes: Buffer) {
  if (bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png'
  if (bytes.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg'
  if (/^GIF8[79]a$/.test(bytes.toString('latin1', 0, 6))) return 'image/gif'
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') return 'image/webp'
  throw Error('Unsupported image')
}

export async function fetchMedia(url: URL, kind: MediaKind) {
  const limit = kind === 'image' ? 4 * 1024 * 1024 : 256 * 1024
  const signal = AbortSignal.timeout(12000)
  // DNS lookup cannot be cancelled. Stop waiting at the request deadline
  // and discard late answers before they can start an HTTPS connection.
  const address = await new Promise<string>((resolve, reject) => {
    const onAbort = () => reject(signal.reason)
    signal.addEventListener('abort', onAbort, { once: true })
    lookup(url.hostname, { family: 4 })
      .then(result => resolve(result.address), reject)
      .finally(() => signal.removeEventListener('abort', onAbort))
  })
  signal.throwIfAborted()
  if (!isPublicAddress(address)) throw Error('Non-public address')
  // Connect only to the checked address. Preserve the approved DNS name for
  // TLS certificate validation, SNI and the Host header. No Chromium cookies.
  return new Promise<string>((resolve, reject) => {
    const request = get({
      hostname: address, servername: url.hostname, path: url.pathname + url.search,
      headers: { Host: url.hostname, Accept: kind === 'image' ? 'image/png,image/jpeg,image/gif,image/webp' : 'application/json' },
      agent: false, signal,
    }, response => {
      const type = response.headers['content-type']?.split(';')[0].trim().toLowerCase()
      if (response.statusCode !== 200 || Number(response.headers['content-length']) > limit) {
        response.destroy()
        reject(Error('Media unavailable'))
        return
      }
      const chunks: Buffer[] = []
      let size = 0
      response.on('error', reject)
      response.on('data', (chunk: Buffer) => {
        size += chunk.length
        if (size > limit) response.destroy(Error('Media too large'))
        else chunks.push(chunk)
      })
      response.on('end', () => {
        try {
          const bytes = Buffer.concat(chunks)
          if (kind === 'metadata') {
            const json = JSON.parse(bytes.toString('utf8'))
            if (!json || Array.isArray(json) || typeof json !== 'object') throw Error('Invalid metadata')
            resolve(JSON.stringify(json))
          } else {
            const mime = rasterType(bytes)
            if (type !== mime && type !== 'application/octet-stream') throw Error('Unexpected image type')
            resolve('data:' + mime + ';base64,' + bytes.toString('base64'))
          }
        } catch (error) { reject(error) }
      })
    })
    request.on('error', reject)
  })
}
