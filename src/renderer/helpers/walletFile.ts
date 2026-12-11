// Shared Latch authenticated wallet format. Legacy v3 files are import-only.
import { seal, open, openLegacy } from '@/utils/latch/encryption.js'
export type EncryptedWalletFile = Record<string, unknown> & {
  format?: string
  Crypto?: { kdf?: string; cipher?: string }
}
export async function encryptWalletFile(hexSeed: string, password: string): Promise<EncryptedWalletFile> {
  hexSeed = hexSeed.replace(/^0x/i, '')
  if (!/^[0-9a-f]{102}$/i.test(hexSeed)) throw new Error('Invalid QRL extended seed')
  return seal({hexSeed}, password, 'wallet')
}
export async function decryptWalletFile(file: EncryptedWalletFile, password: string): Promise<string> {
  if (file?.format === 'qrl-latch-encrypted') {
    const value = await open(file,password,'wallet')
    if (!/^[0-9a-f]{102}$/i.test(value.hexSeed)) throw new Error('Invalid wallet contents')
    return value.hexSeed
  }
  return openLegacy(file,password)
}
export function downloadWalletFile(file: EncryptedWalletFile, suggestedName: string): void {
  const url=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}))
  const link=document.createElement('a');link.href=url;link.download=suggestedName;link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
