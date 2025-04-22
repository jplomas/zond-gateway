import { createWallet } from '../services/qrllib'

self.onmessage = async e => {
  try {
    const wallet = await createWallet(e.data.treeHeight, e.data.hashFunction)
    self.postMessage({ success: true, wallet })
  } catch (error) {
    self.postMessage({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
}
