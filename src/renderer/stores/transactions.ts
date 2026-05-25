import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getTransactionReceipt } from '@/helpers/rpc'
import { useNetworkStore } from '@/stores/network'

export type TxStatus = 'pending' | 'confirmed' | 'failed'

export interface TxRecord {
  hash: string
  from: string
  to: string
  amount: string // in QRL units, as the user typed it
  status: TxStatus
  timestamp: number
  chainId?: number
  blockNumber?: string
}

const STORAGE_KEY = 'qrl-transactions'
const MAX_ENTRIES = 500
const POLL_INTERVAL_MS = 5_000
// Give up actively polling after ~10 minutes — user can reload to retry.
const MAX_POLL_AGE_MS = 10 * 60 * 1000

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
    // Resume polling for any tx still marked pending after a reload.
    for (const tx of transactions.value) {
      if (tx.status === 'pending') schedulePoll(tx.hash)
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

  const pollOnce = async (hash: string) => {
    const tx = transactions.value.find(t => t.hash === hash)
    if (!tx || tx.status !== 'pending') {
      stopPolling(hash)
      return
    }
    if (Date.now() - tx.timestamp > MAX_POLL_AGE_MS) {
      // Give up but leave the entry as pending — a manual reload can re-check.
      stopPolling(hash)
      return
    }
    try {
      const networkStore = useNetworkStore()
      const url = networkStore.getApiUrl()
      const receipt = await getTransactionReceipt(url, hash)
      if (receipt) {
        const status: TxStatus = receipt.status === '0x1' ? 'confirmed' : 'failed'
        const idx = transactions.value.findIndex(t => t.hash === hash)
        if (idx !== -1) {
          transactions.value[idx] = {
            ...transactions.value[idx],
            status,
            blockNumber: receipt.blockNumber,
          }
          save()
        }
        stopPolling(hash)
        return
      }
    } catch (err) {
      // Network blip — keep polling.
      console.debug('Receipt poll error for', hash, err)
    }
    // Not yet mined; reschedule.
    pollers.set(hash, setTimeout(() => pollOnce(hash), POLL_INTERVAL_MS))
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
    await pollOnce(hash)
  }

  const refreshAll = async () => {
    const pending = transactions.value.filter(t => t.status === 'pending')
    await Promise.all(pending.map(t => refresh(t.hash)))
  }

  load()

  return { transactions, load, add, updateStatus, refresh, refreshAll, clear }
})
