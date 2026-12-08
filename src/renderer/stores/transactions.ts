import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getTransactionByHash, getTransactionReceipt } from '@/helpers/rpc'
import { useNetworkStore } from '@/stores/network'

export type TxStatus = 'pending' | 'confirmed' | 'failed'

export interface TxRecord {
  hash: string
  from: string
  to: string
  amount: string // in QRL units, as the user typed it
  status: TxStatus
  timestamp: number
  chainId?: number | string
  blockNumber?: string
}

const STORAGE_KEY = 'qrl-transactions'
const MAX_ENTRIES = 500
const POLL_INTERVAL_MS = 5_000
// After this age we keep polling but at a slower cadence so we don't hammer
// the node for txs that may never land. User-initiated refresh always polls.
const SLOW_POLL_AFTER_MS = 10 * 60 * 1000
const SLOW_POLL_INTERVAL_MS = 30_000

export const useTransactionsStore = defineStore('transactions', () => {
  const transactions = ref<TxRecord[]>([])
  const pollers = new Map<string, ReturnType<typeof setTimeout>>()

  const load = () => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) {
      transactions.value = []
      return
    }
    try {
      const parsed = JSON.parse(saved)
      transactions.value = Array.isArray(parsed) ? parsed : []
    } catch (e) {
      console.error('Failed to parse transactions:', e)
      transactions.value = []
    }
    // Resume any pending txs — check the receipt immediately so txs that
    // confirmed while the app was closed don't sit pending for a poll cycle,
    // and fall back to polling if still unmined.
    for (const tx of transactions.value) {
      if (tx.status === 'pending') void refresh(tx.hash)
    }
  }

  const save = () => {
    const trimmed = transactions.value.slice(0, MAX_ENTRIES)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
  }

  const stopPolling = (hash: string) => {
    const handle = pollers.get(hash)
    if (handle !== undefined) {
      clearTimeout(handle)
      pollers.delete(hash)
    }
  }

  const settle = (hash: string, status: TxStatus, blockNumber?: string) => {
    const idx = transactions.value.findIndex(t => t.hash === hash)
    if (idx === -1) return
    transactions.value[idx] = {
      ...transactions.value[idx],
      status,
      ...(blockNumber ? { blockNumber } : {}),
    }
    save()
  }

  // One-shot mined-status check. Returns true if the tx settled (confirmed
  // /failed) or is no longer pending. Never schedules further polls.
  //
  // Prefer the receipt (gives us success vs revert), but fall back to
  // getTransactionByHash so we still detect confirmation on nodes/proxies
  // that don't expose receipts. A non-null blockNumber from the by-hash
  // path is treated as confirmed.
  const checkReceipt = async (hash: string): Promise<boolean> => {
    const tx = transactions.value.find(t => t.hash === hash)
    if (!tx || tx.status !== 'pending') return true
    const networkStore = useNetworkStore()
    const url = networkStore.getApiUrl()
    try {
      const receipt = await getTransactionReceipt(url, hash)
      if (receipt) {
        const status: TxStatus =
          receipt.status === '0x1' || receipt.status === '0x01' ? 'confirmed'
          : receipt.status === '0x0' || receipt.status === '0x00' ? 'failed'
          : 'confirmed' // pre-Byzantium / missing status — treat mined as confirmed
        settle(hash, status, receipt.blockNumber)
        return true
      }
    } catch (err) {
      console.warn('qrl_getTransactionReceipt failed for', hash, err)
    }
    try {
      const tx = await getTransactionByHash(url, hash)
      if (tx && tx.blockNumber) {
        settle(hash, 'confirmed', tx.blockNumber)
        return true
      }
    } catch (err) {
      console.warn('qrl_getTransactionByHash failed for', hash, err)
    }
    return false
  }

  const pollOnce = async (hash: string) => {
    const settled = await checkReceipt(hash)
    if (settled) {
      stopPolling(hash)
      return
    }
    const tx = transactions.value.find(t => t.hash === hash)
    if (!tx) {
      stopPolling(hash)
      return
    }
    const age = Date.now() - tx.timestamp
    const interval = age > SLOW_POLL_AFTER_MS ? SLOW_POLL_INTERVAL_MS : POLL_INTERVAL_MS
    pollers.set(hash, setTimeout(() => pollOnce(hash), interval))
  }

  const schedulePoll = (hash: string) => {
    if (pollers.has(hash)) return
    pollers.set(hash, setTimeout(() => pollOnce(hash), POLL_INTERVAL_MS))
  }

  const add = (tx: TxRecord) => {
    // De-dupe by hash if the same broadcast somehow lands twice.
    const existing = transactions.value.findIndex(t => t.hash === tx.hash)
    if (existing !== -1) {
      transactions.value[existing] = tx
    } else {
      transactions.value.unshift(tx)
    }
    save()
    if (tx.status === 'pending') schedulePoll(tx.hash)
  }

  const updateStatus = (hash: string, status: TxStatus) => {
    const idx = transactions.value.findIndex(t => t.hash === hash)
    if (idx === -1) return
    transactions.value[idx] = { ...transactions.value[idx], status }
    save()
    if (status !== 'pending') stopPolling(hash)
  }

  const clear = () => {
    for (const hash of pollers.keys()) stopPolling(hash)
    transactions.value = []
    save()
  }

  const refresh = async (hash: string) => {
    stopPolling(hash)
    const settled = await checkReceipt(hash)
    if (!settled) schedulePoll(hash)
  }

  const refreshAll = async () => {
    const pending = transactions.value.filter(t => t.status === 'pending')
    await Promise.all(pending.map(t => refresh(t.hash)))
  }

  load()

  return { transactions, load, add, updateStatus, refresh, refreshAll, clear }
})
