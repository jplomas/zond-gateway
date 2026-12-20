import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getTransactionReceipt } from '@/helpers/rpc'
import { useNetworkStore } from '@/stores/network'

export type TxStatus = 'pending' | 'confirmed' | 'failed'

export interface TxRecord {
  hash: string
  from: string
  to: string
  amount: string // in QRL units, formatted from the signed value
  asset?: { description: string; destination: string }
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

  const sameChain = (a: unknown, b: unknown) => {
    try { return BigInt(a as string | number) === BigInt(b as string | number) }
    catch { return false }
  }

  // One-shot mined-status check. Returns true if the tx settled (confirmed
  // /failed) or is no longer pending. Never schedules further polls.
  //
  // A status is recorded only from a receipt for this exact hash carrying an
  // explicit success or failure flag, read from an endpoint on the chain the
  // transaction was sent on. Anything else leaves the record pending: the
  // endpoint is not trusted to imply a result by omission.
  const checkReceipt = async (hash: string): Promise<boolean> => {
    const tx = transactions.value.find(t => t.hash === hash)
    if (!tx || tx.status !== 'pending') return true
    const networkStore = useNetworkStore()
    const url = networkStore.getApiUrl()
    if (!url || (tx.chainId !== undefined && !sameChain(tx.chainId, networkStore.chainId))) return false
    try {
      const receipt = await getTransactionReceipt(url, hash)
      if (url !== networkStore.getApiUrl()) return false
      if (receipt && typeof receipt.transactionHash === 'string' && receipt.transactionHash.toLowerCase() === hash.toLowerCase()) {
        const status: TxStatus | null =
          receipt.status === '0x1' ? 'confirmed' : receipt.status === '0x0' ? 'failed' : null
        if (status) {
          settle(hash, status, typeof receipt.blockNumber === 'string' ? receipt.blockNumber : undefined)
          return true
        }
      }
    } catch (err) {
      console.warn('qrl_getTransactionReceipt failed for', hash, err)
    }
    return false
  }

  const inFlight = new Set<string>()

  const pollOnce = async (hash: string) => {
    if (inFlight.has(hash)) return
    inFlight.add(hash)
    let settled: boolean
    try { settled = await checkReceipt(hash) }
    finally { inFlight.delete(hash) }
    stopPolling(hash)
    if (settled) return
    const tx = transactions.value.find(t => t.hash === hash)
    if (!tx) return
    const age = Date.now() - tx.timestamp
    const interval = age > SLOW_POLL_AFTER_MS ? SLOW_POLL_INTERVAL_MS : POLL_INTERVAL_MS
    pollers.set(hash, setTimeout(() => pollOnce(hash), interval))
  }

  const schedulePoll = (hash: string) => {
    if (pollers.has(hash)) return
    pollers.set(hash, setTimeout(() => pollOnce(hash), POLL_INTERVAL_MS))
  }

  const add = (tx: TxRecord) => {
    // Hashes are computed locally from the signed bytes, so an equal hash is
    // the same transaction: keep the existing record and never overwrite it.
    if (!transactions.value.some(t => t.hash === tx.hash)) {
      // Written before it is published: if the save throws, History never
      // shows a record that was not stored (and, for a local send, not sent).
      const next = [tx, ...transactions.value]
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, MAX_ENTRIES)))
      transactions.value = next
    }
    if (tx.status === 'pending') schedulePoll(tx.hash)
  }

  const updateStatus = (hash: string, status: TxStatus) => {
    const idx = transactions.value.findIndex(t => t.hash === hash)
    if (idx === -1) return
    transactions.value[idx] = { ...transactions.value[idx], status }
    save()
    if (status !== 'pending') stopPolling(hash)
  }

  // Drops a record whose broadcast the node rejected outright.
  const remove = (hash: string) => {
    stopPolling(hash)
    transactions.value = transactions.value.filter(t => t.hash !== hash)
    save()
  }

  const hasPendingFrom = (from: string, chainId: string | number) =>
    transactions.value.some(t =>
      t.status === 'pending' && t.from.toLowerCase() === from.toLowerCase() &&
      t.chainId !== undefined && sameChain(t.chainId, chainId))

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

  return { transactions, load, add, remove, hasPendingFrom, updateStatus, refresh, refreshAll, clear }
})
