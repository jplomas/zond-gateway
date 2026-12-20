import { app, dialog } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { MediaKind, MediaReply } from 'shared/bridge'
import { handle } from './security'
import { fetchMedia, mediaUrl } from './nftFetch'

export function registerNftMedia() {
  const file = join(app.getPath('userData'), 'nft-media-hosts.json')
  const session = new Set<string>()
  const saved = new Set<string>()
  try {
    const hosts = JSON.parse(readFileSync(file, 'utf8'))
    if (Array.isArray(hosts)) for (const host of hosts) {
      if (typeof host === 'string' && mediaUrl('https://' + host).hostname === host) saved.add(host)
    }
  } catch { /* First run or invalid settings. */ }
  const persist = (hosts: string[]) => writeFileSync(file, JSON.stringify(hosts), { mode: 0o600 })
  const list = () => [...new Set([...saved, ...session])].sort().map(host => ({ host, persistent: saved.has(host) }))
  handle('nft-hosts', list)
  let generation = 0
  handle('nft-revoke', (host: string | null) => {
    persist([...saved].filter(value => host !== null && host !== value))
    generation++
    if (host === null) { saved.clear(); session.clear() }
    else { saved.delete(host); session.delete(host) }
    return list()
  })
  let prompting = false
  handle('nft-media', async (input: string, kind: MediaKind, ask: boolean): Promise<MediaReply> => {
    const current = generation
    try {
      if (kind !== 'metadata' && kind !== 'image') return { status: 'failed' }
      const url = mediaUrl(input)
      const host = url.hostname
      if (!saved.has(host) && !session.has(host)) {
        if (ask !== true || prompting) return { status: 'permission', host }
        prompting = true
        try {
          const { response } = await dialog.showMessageBox({
            type: 'question', title: 'NFT media permission',
            message: 'Load NFT ' + (kind === 'metadata' ? 'metadata' : 'artwork') + ' from ' + host + '?',
            detail: 'This site can see your IP address and the requested URL, which may identify the NFT. Allow once lasts until Gateway quits. You can revoke access in Settings.',
            buttons: ['Deny', 'Allow once', 'Always allow'], defaultId: 0, cancelId: 0, noLink: true,
          })
          if (current !== generation || (response !== 1 && response !== 2)) return { status: 'denied' }
          if (response === 2) { persist([...saved, host]); saved.add(host) }
          else session.add(host)
        } finally { prompting = false }
      }
      const data = await fetchMedia(url, kind)
      return current === generation ? { status: 'loaded', data } : { status: 'denied' }
    } catch { return { status: 'failed' } }
  })
}
