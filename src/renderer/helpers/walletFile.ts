import { seal } from '@/utils/latch/encryption.js'
import { exportKeystore, importWallet, validateKeystore } from '@/utils/latch/keystore.js'

export type EncryptedWalletFile = Record<string, unknown>

// Serialize requests and release each worker's 256 MiB heap before the next.
let pending = Promise.resolve()
function derive(options: unknown): Promise<Uint8Array> {
  const result = pending.then(async () => {
    const worker = new Worker(new URL('./argon.worker.ts', import.meta.url), { type: 'module' })
    try {
      return await new Promise<Uint8Array>((resolve, reject) => {
        worker.onmessage = ({ data }) =>
          data instanceof Uint8Array ? resolve(data) : reject(Error('Argon2id failed'))
        worker.onerror = () => reject(Error('Could not start Argon2id'))
        worker.onmessageerror = () => reject(Error('Invalid worker reply'))
        worker.postMessage(options)
      })
    } finally {
      worker.terminate()
    }
  })
  pending = result.then(
    () => undefined,
    () => undefined,
  )
  return result
}

export function parseWalletFile(input: string): EncryptedWalletFile {
  const file = JSON.parse(input)
  if (
    file?.type === 'qrl-encrypted-wallet' &&
    file.version === 1 &&
    file.wallet?.format === 'qrl-latch-encrypted' &&
    file.wallet.purpose === 'wallet'
  )
    return file
  if (file?.format === 'qrl-latch-encrypted' && file.purpose === 'wallet') return file
  if (file?.version === 3 && file.Crypto?.kdf === 'scrypt' && file.Crypto.cipher === 'aes-128-ctr')
    return file
  return validateKeystore(file)
}

export const encryptWalletFile = (seed: string, password: string) => exportKeystore(seed, password, derive)
export const decryptWalletFile = (file: EncryptedWalletFile, password: string) =>
  importWallet(file, password, derive)

// Existing Latch devices expect a scrypt envelope in the QR transfer.
export const encryptLatchTransfer = (seed: string, password: string) =>
  seal({ hexSeed: seed.replace(/^0x/i, '') }, password, 'wallet')

export function downloadWalletFile(file: EncryptedWalletFile, suggestedName: string): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = suggestedName
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
