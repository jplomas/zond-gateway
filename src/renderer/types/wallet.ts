export interface WalletItem {
  id: string
  name: string
  address: string
  balance: number
  seedPhrase?: string
  otsKeysUsed?: number[]
  shortAddress?: string
  treeHeight?: number
  hashFunction?: string
  createdAt?: number
}
