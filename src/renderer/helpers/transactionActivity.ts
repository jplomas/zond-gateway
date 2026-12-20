import type { TxRecord } from '../stores/transactions.ts'

// The wire destination remains the contract for an asset transfer.
export const transactionRecipient = (tx: TxRecord) => tx.asset?.destination ?? tx.to

export function walletActivity(tx: TxRecord, address: string) {
  const wallet = address.toLowerCase()
  const recipient = transactionRecipient(tx)
  if (tx.from?.toLowerCase() === wallet) return { direction: 'send', counterparty: recipient } as const
  if (recipient?.toLowerCase() === wallet) return { direction: 'receive', counterparty: tx.from } as const
  return null
}
