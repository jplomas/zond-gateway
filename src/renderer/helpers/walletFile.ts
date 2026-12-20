import { seal } from '../utils/latch/encryption.js'
import { exportKeystore, importBackupAccount, importWallet, validateKeystore } from '../utils/latch/keystore.js'

type EncryptedWalletFile = Record<string, unknown>
type BackupAccount = EncryptedWalletFile & { address: string }
export type ParsedWalletFile = { single: EncryptedWalletFile } | { keystores: BackupAccount[] }

export const MAX_BACKUP_BYTES = 1024 * 1024
export const MAX_WALLET_BYTES = 100000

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

export function parseWalletFile(input: string, expectedAddress?: string): ParsedWalletFile {
  const size = new TextEncoder().encode(input).length
  if (size > MAX_BACKUP_BYTES) throw Error('Wallet backup too large')
  let file
  try {
    file = JSON.parse(input)
  } catch {
    throw Error('Invalid wallet JSON')
  }
  if (file && typeof file === 'object' && 'keystores' in file) {
    // Public labels, account lists and network settings never select a key.
    if (file.version !== '0.1.1' || Object.keys(file).length !== 5 ||
        typeof file.exportedAt !== 'string' || !Array.isArray(file.accounts) ||
        !file.accounts.every((a: unknown) => typeof a === 'string') ||
        typeof file.activeChain?.chainId !== 'string' || typeof file.activeChain?.chainName !== 'string' ||
        !Array.isArray(file.keystores)) throw Error('Unsupported QRL Web3 Wallet backup')
    if (!file.keystores.length) throw Error('No encrypted software accounts in this backup')
    const keystores: BackupAccount[] = file.keystores.map((entry: unknown) => validateKeystore(entry, true))
    if (!expectedAddress) return { keystores }
    const matches = keystores.filter(k => k.address.toLowerCase() === expectedAddress.toLowerCase())
    if (!matches.length) throw Error('The selected wallet is missing from this backup')
    if (matches.length > 1) throw Error('Duplicate wallet in this backup')
    return { keystores: matches }
  }
  if (size > MAX_WALLET_BYTES) throw Error('Wallet file too large')
  if (
    file?.type === 'qrl-encrypted-wallet' &&
    file.version === 1 &&
    file.wallet?.format === 'qrl-latch-encrypted' &&
    file.wallet.purpose === 'wallet'
  )
    return { single: file }
  if (file?.format === 'qrl-latch-encrypted' && file.purpose === 'wallet') return { single: file }
  if (file?.version === 3 && file.Crypto?.kdf === 'scrypt' && file.Crypto.cipher === 'aes-128-ctr')
    return { single: file }
  return { single: validateKeystore(file) }
}

export const encryptWalletFile = (seed: string, password: string) => exportKeystore(seed, password, derive)
export function decryptWalletFile(file: ParsedWalletFile, password: string, index = 0) {
  if ('single' in file) return importWallet(file.single, password, derive)
  return importBackupAccount(file.keystores[index], password, derive)
}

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
