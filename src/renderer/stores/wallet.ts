import { defineStore } from 'pinia'
import type { WalletItem } from '@/types/wallet'
import { initializeQRLLIB } from '@/utils/qrllib'
import * as qrlAddressValidator from '@theqrl/validate-qrl-address'

interface WalletState {
  wallets: WalletItem[]
}

// QRLLIB is loaded from the window object
declare global {
  interface Window {
    QRLLIB: any
  }
}

export const useWalletStore = defineStore('wallet', {
  state: (): WalletState => ({
    wallets: [],
  }),

  actions: {
    loadWallets() {
      const savedWallets = localStorage.getItem('qrl-wallets')
      if (savedWallets) {
        try {
          this.wallets = JSON.parse(savedWallets)
        } catch (e) {
          console.error('Failed to parse saved wallets:', e)
          this.wallets = []
        }
      }
    },

    saveWallets() {
      localStorage.setItem('qrl-wallets', JSON.stringify(this.wallets))
    },

    addWallet(wallet: WalletItem) {
      if (!('lastBalanceUpdate' in wallet)) {
        wallet.lastBalanceUpdate = 0
      }
      this.wallets.push(wallet)
      this.saveWallets()
    },

    updateWallet(id: string, updates: Partial<WalletItem>) {
      const index = this.wallets.findIndex(w => w.id === id)
      if (index !== -1) {
        this.wallets[index] = { ...this.wallets[index], ...updates }
        if ('balance' in updates) {
          this.wallets[index].lastBalanceUpdate = Date.now()
        }
        this.saveWallets()
      }
    },

    deleteWallet(id: string) {
      const index = this.wallets.findIndex(w => w.id === id)
      if (index !== -1) {
        this.wallets.splice(index, 1)
        this.saveWallets()
      }
    },

    getWallet(id: string): WalletItem | undefined {
      return this.wallets.find(w => w.id === id)
    },

    async createXMSSFromSeed(seed: string): Promise<any> {
      // Ensure QRLLIB is initialized
      await initializeQRLLIB()

      try {
        // Validate input
        if (!seed) {
          throw new Error('Seed is required')
        }

        console.log('Raw input:', seed)

        // Clean and normalize the input
        // First normalize whitespace to single spaces
        const normalizedSeed = seed
          .trim() // Remove leading/trailing whitespace
          .replace(/\s+/g, ' ') // Replace multiple spaces with single space

        // Then remove punctuation and convert to lowercase
        const cleanedSeed = normalizedSeed
          .replace(/[^a-z0-9\s]/g, '') // Remove punctuation and special chars
          .toLowerCase() // Convert to lowercase
          .trim() // Final trim in case punctuation was at start/end

        console.log('Normalized seed:', normalizedSeed)
        console.log('Cleaned seed:', cleanedSeed)
        console.log('Word count:', cleanedSeed.split(' ').length)

        let xmss: any
        try {
          if (/^[0-9a-f]{102}$/.test(cleanedSeed)) {
            // Hexseed
            console.log('Creating XMSS from hexseed')
            xmss = window.QRLLIB.Xmss.fromHexSeed(cleanedSeed)
          } else {
            // Mnemonic
            console.log('Creating XMSS from mnemonic')
            xmss = window.QRLLIB.Xmss.fromMnemonic(cleanedSeed)
          }
        } catch (qrllibError) {
          console.error('QRLLIB error:', qrllibError)
          // Try to get a meaningful error message
          let errorMessage = 'Unknown error'
          if (typeof qrllibError === 'string') {
            errorMessage = qrllibError
          } else if (window.QRLLIB?.getErrorMessage) {
            errorMessage =
              window.QRLLIB.getErrorMessage(qrllibError) || 'Unknown error'
          }
          throw new Error(`QRLLIB error: ${errorMessage}`)
        }

        // Verify the XMSS object was created successfully
        if (!xmss) {
          throw new Error(
            'Failed to create XMSS object - returned null/undefined'
          )
        }

        // Verify we can get the address and mnemonic
        const address = xmss.getAddress()
        const mnemonic = xmss.getMnemonic()
        if (!address || !mnemonic) {
          throw new Error(
            `Failed to get address or mnemonic from XMSS object. Address: ${address}, Mnemonic: ${mnemonic}`
          )
        }

        console.log('XMSS object created successfully')
        console.log('Address:', address)
        console.log('Mnemonic:', mnemonic)
        return xmss
      } catch (error: unknown) {
        console.error('Error in createXMSSFromSeed:', error)
        if (error instanceof Error) {
          throw new Error(`Failed to create XMSS from seed: ${error.message}`)
        } else {
          throw new Error('Failed to create XMSS from seed: Unknown error')
        }
      }
    },

    async importWallet(seed: string, name?: string): Promise<WalletItem> {
      try {
        // Stage 1: Remove any chars not valid in either hexseed or mnemonic
        const cleanedInput = seed
          .replace(/[^a-zA-Z0-9\s]/g, '') // Remove all punctuation and special chars
          .trim()

        // Stage 2: Normalize whitespace - ensure single spaces between words
        const normalizedInput = cleanedInput
          .split(/\s+/) // Split on any whitespace
          .filter(word => word.length > 0) // Remove empty strings
          .join(' ')

        // Stage 3: Determine if it's a hexseed or mnemonic
        const potentialHex = normalizedInput.replace(/\s+/g, '')
        const isHexseed = /^[0-9a-fA-F]{102}$/.test(potentialHex)

        let cleanedSeed: string
        if (isHexseed) {
          cleanedSeed = potentialHex.toLowerCase()
        } else {
          // For mnemonic, ensure all words contain only letters
          const words = normalizedInput.split(' ')
          if (
            words.length !== 34 ||
            !words.every(word => /^[a-zA-Z]+$/.test(word))
          ) {
            throw new Error(
              'Invalid mnemonic: must be 34 words containing only letters'
            )
          }
          cleanedSeed = normalizedInput.toLowerCase()
        }

        // Generate a unique ID for the wallet
        const id = crypto.randomUUID()

        // Create XMSS object from seed
        const xmss = await this.createXMSSFromSeed(cleanedSeed)

        // Get address and mnemonic from XMSS object
        const address = xmss.getAddress()
        const mnemonic = xmss.getMnemonic()

        // Get OTS key information from address
        const addressInfo = qrlAddressValidator.hexString(address)
        if (!addressInfo.result || !addressInfo.sig) {
          throw new Error('Invalid QRL address')
        }

        const totalOtsKeys = addressInfo.sig.number || 1024 // Default to 1024 if not specified
        const currentOtsKeyIndex = xmss.getIndex()

        // Create the wallet object
        const wallet: WalletItem = {
          id,
          name: name || 'Imported Wallet',
          address,
          balance: 0,
          seedPhrase: cleanedSeed,
          otsKeysUsed: Array.from(
            { length: totalOtsKeys },
            (_, i) => i < currentOtsKeyIndex
          ),
          xmss, // Store the XMSS object
        }

        // Add the wallet to the store
        this.addWallet(wallet)

        return wallet
      } catch (error) {
        console.error('Error importing wallet:', error)
        throw error
      }
    },

    shouldUpdateBalance(id: string, force = false) {
      const wallet = this.wallets.find(w => w.id === id)
      if (!wallet) return true
      if (force) return true
      return (
        !wallet.lastBalanceUpdate ||
        Date.now() - wallet.lastBalanceUpdate > 10 * 60 * 1000
      )
    },
  },
})
