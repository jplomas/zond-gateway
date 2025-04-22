import { defineStore } from 'pinia'
import type { Wallet } from '../../types/wallet'

export const useWalletStore = defineStore('wallet', {
  state: () => ({
    wallet: null as Wallet | null,
  }),

  actions: {
    async saveWallet(wallet: Wallet) {
      this.wallet = wallet
      // TODO: Implement wallet persistence (e.g., encrypt and save to file)
    },

    clearWallet() {
      this.wallet = null
    },
  },
})
