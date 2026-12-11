export const ENVIRONMENT = {
  IS_DEV: process.env.NODE_ENV === 'development',
}

// Testnet JSON-RPC endpoint, set at build time from VITE_TESTNET_RPC (.env).
export const TESTNET_RPC: string =
  import.meta.env.VITE_TESTNET_RPC || 'http://127.0.0.1:8545'

export const PLATFORM = {
  IS_MAC: process.platform === 'darwin',
  IS_WINDOWS: process.platform === 'win32',
  IS_LINUX: process.platform === 'linux',
}
