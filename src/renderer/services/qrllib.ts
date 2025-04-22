import type { Wallet } from '../../types/wallet'
import { toUint8Vector } from '../utils/qrllib'
// import '@theqrl/qrllib-browserify/dist/qrllib'

// QRLLIB is loaded from the window object
declare global {
  interface Window {
    QRLLIB: any
  }
}

export const createWallet = async (
  treeHeight: number,
  hashFunction: string
): Promise<Wallet> => {
  // First, return a promise that resolves after a short delay
  // This gives the UI time to update
  await new Promise(resolve => setTimeout(resolve, 100))

  try {
    console.log('QRLLIB service: Starting wallet creation')
    console.log('QRLLIB service: Checking QRLLIB availability:', window.QRLLIB)

    // Check if QRLLIB and required functions are available
    const missingFunctions = []
    if (!window.QRLLIB) missingFunctions.push('QRLLIB')
    if (!window.QRLLIB?.str2bin) missingFunctions.push('str2bin')
    if (!window.QRLLIB?.Xmss) missingFunctions.push('Xmss')
    if (!window.QRLLIB?.Uint8Vector) missingFunctions.push('Uint8Vector')
    if (!window.QRLLIB?.Xmss?.fromParameters)
      missingFunctions.push('Xmss.fromParameters')

    if (missingFunctions.length > 0) {
      throw new Error(
        `QRLLIB is not properly initialized. Missing functions: ${missingFunctions.join(', ')}`
      )
    }

    console.log('QRLLIB service: Generating random seed')
    // Generate random seed
    const entropy = new Uint8Array(48)
    crypto.getRandomValues(entropy)

    console.log('QRLLIB service: Converting to Uint8Vector')
    // Convert to QRLLIB's Uint8Vector format
    const randomSeed = toUint8Vector(entropy)

    console.log('QRLLIB service: Creating XMSS instance')
    // Create a new XMSS tree using the QRLLib instance
    const xmss = new window.QRLLIB.Xmss.fromParameters(
      randomSeed,
      treeHeight,
      hashFunction
    )
    console.log('QRLLIB service: XMSS instance created')

    const mnemonic = xmss.getMnemonic()
    const address = xmss.getAddress()
    console.log('QRLLIB service: Got mnemonic and address')

    return {
      address,
      mnemonic,
      treeHeight,
      hashFunction,
      createdAt: new Date().toISOString(),
    }
  } catch (error) {
    console.error('QRLLIB service: Error creating wallet:', error)
    throw error
  }
}

export const encryptWallet = async (
  wallet: Wallet,
  password: string
): Promise<string> => {
  try {
    // Wait for QRLLIB to be ready
    await new Promise<void>(resolve => {
      if (window.QRLLIB) {
        resolve()
      } else {
        window.addEventListener('qrllib-loaded', () => resolve())
      }
    })

    // Convert wallet data to bytes
    const walletBytes = window.QRLLIB.str2bin(JSON.stringify(wallet))

    // Generate a random salt
    const salt = new Uint8Array(32)
    crypto.getRandomValues(salt)

    // Encrypt the wallet using QRLLIB's encryption
    const encryptedWallet = window.QRLLIB.encryptBytes(
      walletBytes,
      password,
      salt
    )
    return Buffer.from(encryptedWallet).toString('base64')
  } catch (error) {
    console.error('Error encrypting wallet:', error)
    throw error
  }
}

export const decryptWallet = async (
  encryptedWallet: string,
  password: string
): Promise<Wallet> => {
  try {
    // Wait for QRLLIB to be ready
    await new Promise<void>(resolve => {
      if (window.QRLLIB) {
        resolve()
      } else {
        window.addEventListener('qrllib-loaded', () => resolve())
      }
    })

    // Convert base64 to bytes
    const encryptedBytes = Buffer.from(encryptedWallet, 'base64')

    // Decrypt the wallet using QRLLIB's decryption
    const decryptedBytes = window.QRLLIB.decryptBytes(encryptedBytes, password)
    const decryptedString = window.QRLLIB.bin2hstr(decryptedBytes)
    return JSON.parse(decryptedString)
  } catch (error) {
    console.error('Error decrypting wallet:', error)
    throw error
  }
}
