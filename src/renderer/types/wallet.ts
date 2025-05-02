export interface WalletItem {
  id: string
  name: string
  address: string
  balance: number
  seedPhrase?: string
  otsKeysUsed?: boolean[] // Array of booleans indicating which OTS keys have been used
  shortAddress?: string
  treeHeight?: number
  hashFunction?: string
  createdAt?: number
  xmss?: any // QRLLIB XMSS object
  lastBalanceUpdate?: number
}
