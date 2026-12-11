import { defineStore } from 'pinia'
import { MLDSA87, newWalletFromExtendedSeed } from '@theqrl/wallet.js'
import type { WalletItem, WalletSecrets } from '@/types/wallet'
import { addressMatches, toQAddress } from '@/helpers/address'

interface WalletState {
  wallets: WalletItem[]
}

function stripHexPrefix(s: string): string {
  return s.startsWith('0x') || s.startsWith('0X') ? s.slice(2) : s
}

function normalizeMnemonic(input: string): string {
  return input
    .replace(/[^a-zA-Z\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
}

function shortOf(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-6)}`
}

function buildAddressEntry(address: string, name?: string, watchOnly = false): WalletItem {
  return {
    id: crypto.randomUUID(),
    name: name?.trim() || 'New Wallet',
    address,
    shortAddress: shortOf(address),
    balance: 0,
    createdAt: Date.now(),
    lastBalanceUpdate: 0,
    watchOnly,
  }
}

export interface CreateResult {
  wallet: WalletItem
  secrets: WalletSecrets
}

export const useWalletStore = defineStore('wallet', {
  state: (): WalletState => ({
    wallets: [],
  }),

  actions: {
    loadWallets() {
      const saved = localStorage.getItem('qrl-wallets')
      if (!saved) return
      try {
        this.wallets = JSON.parse(saved)
      } catch (e) {
        console.error('Failed to parse saved wallets:', e)
        this.wallets = []
      }
    },

    saveWallets() {
      localStorage.setItem('qrl-wallets', JSON.stringify(this.wallets))
    },

    addWallet(wallet: WalletItem) {
      if (!('lastBalanceUpdate' in wallet)) wallet.lastBalanceUpdate = 0
      this.wallets.push(wallet)
      this.saveWallets()
    },

    updateWallet(id: string, updates: Partial<WalletItem>) {
      const idx = this.wallets.findIndex(w => w.id === id)
      if (idx === -1) return
      this.wallets[idx] = { ...this.wallets[idx], ...updates }
      if ('balance' in updates) {
        this.wallets[idx].lastBalanceUpdate = Date.now()
      }
      this.saveWallets()
    },

    deleteWallet(id: string) {
      const idx = this.wallets.findIndex(w => w.id === id)
      if (idx !== -1) {
        this.wallets.splice(idx, 1)
        this.saveWallets()
      }
    },

    getWallet(id: string): WalletItem | undefined {
      return this.wallets.find(w => w.id === id)
    },

    getByAddress(address: string): WalletItem | undefined {
      return this.wallets.find(w => addressMatches(w.address, address))
    },

    findByValidatedAddress(address: string): WalletItem | undefined {
      return this.getByAddress(toQAddress(address))
    },

    createWallet(name?: string): CreateResult {
      const instance = MLDSA87.newWallet()
      const address = instance.getAddressStr()
      const secrets: WalletSecrets = {
        address,
        hexSeed: instance.getHexExtendedSeed(),
        mnemonic: instance.getMnemonic(),
      }
      const wallet = buildAddressEntry(address, name)
      this.addWallet(wallet)
      return { wallet, secrets }
    },

    importFromHexSeed(hexSeed: string, name?: string): CreateResult {
      const clean = stripHexPrefix(hexSeed.trim().toLowerCase())
      if (!/^[0-9a-f]{102}$/.test(clean)) {
        throw new Error('Invalid hex seed: must be 102 lowercase hex characters (51 bytes)')
      }
      const instance = newWalletFromExtendedSeed(clean)
      const address = instance.getAddressStr()
      const existing = this.findByValidatedAddress(address)
      const wallet = existing ?? buildAddressEntry(address, name)
      if (!existing) this.addWallet(wallet)
      // Proving the seed for an address you were only watching promotes it to owned.
      else if (existing.watchOnly) this.updateWallet(existing.id, { watchOnly: false })
      const secrets: WalletSecrets = {
        address,
        hexSeed: instance.getHexExtendedSeed(),
        mnemonic: instance.getMnemonic(),
      }
      return { wallet, secrets }
    },

    importFromMnemonic(mnemonic: string, name?: string): CreateResult {
      const normalized = normalizeMnemonic(mnemonic)
      if (!normalized) throw new Error('Mnemonic is empty')
      const instance = MLDSA87.newWalletFromMnemonic(normalized)
      const address = instance.getAddressStr()
      const existing = this.findByValidatedAddress(address)
      const wallet = existing ?? buildAddressEntry(address, name)
      if (!existing) this.addWallet(wallet)
      // Proving the seed for an address you were only watching promotes it to owned.
      else if (existing.watchOnly) this.updateWallet(existing.id, { watchOnly: false })
      const secrets: WalletSecrets = {
        address,
        hexSeed: instance.getHexExtendedSeed(),
        mnemonic: instance.getMnemonic(),
      }
      return { wallet, secrets }
    },

    addWatchAddress(address: string, name?: string): WalletItem {
      const qAddress = toQAddress(address)
      const existing = this.getByAddress(qAddress)
      if (existing) return existing
      const wallet = buildAddressEntry(qAddress, name, true)
      this.addWallet(wallet)
      return wallet
    },

    shouldUpdateBalance(id: string, force = false): boolean {
      if (force) return true
      const wallet = this.wallets.find(w => w.id === id)
      if (!wallet) return true
      return (
        !wallet.lastBalanceUpdate ||
        Date.now() - wallet.lastBalanceUpdate > 10 * 60 * 1000
      )
    },
  },
})
