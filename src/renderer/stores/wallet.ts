import { defineStore } from 'pinia'
import type { WalletItem } from '@/types/wallet'

interface WalletState {
  wallets: WalletItem[]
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
      this.wallets.push(wallet)
      this.saveWallets()
    },

    updateWallet(id: string, updates: Partial<WalletItem>) {
      const index = this.wallets.findIndex(w => w.id === id)
      if (index !== -1) {
        this.wallets[index] = { ...this.wallets[index], ...updates }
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
  },
})
