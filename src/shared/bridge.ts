// The complete surface the renderer can reach in the main process. Every entry
// is one named operation; there is no generic channel access.

export interface RpcReply {
  result?: unknown
  error?: { code: number; message: string; data?: unknown }
}

export interface BiometricStatus {
  available: boolean
  supported: boolean
  hasCredential: boolean
}

export type BiometricResult = { success: true } | { success: false; error: string }
export type BiometricUnlockResult = { success: true; password: string } | { success: false; error: string }

export type MediaKind = 'metadata' | 'image'
export type MediaReply = { status: 'loaded'; data: string } | { status: 'permission'; host: string } | { status: 'denied' | 'failed' }
export type MediaHost = { host: string; persistent: boolean }

export interface ZondBridge {
  nftMedia(input: string, kind: MediaKind, ask: boolean): Promise<MediaReply>
  nftHosts(): Promise<MediaHost[]>
  revokeNftHost(host: string | null): Promise<MediaHost[]>
  getAppVersion(): Promise<string>
  cameraAccessStatus(): Promise<string>
  rpcCall(url: string, method: string, params: unknown[]): Promise<RpcReply>
  /** Probes an unsaved endpoint. Resolves to its chain ID and nothing else. */
  rpcTest(url: string): Promise<string>
  /** Tells the main process which custom endpoint RPC calls may reach. */
  setRpcEndpoint(endpoint: string): Promise<boolean>
  biometric: {
    status(): Promise<BiometricStatus>
    enable(password: string): Promise<BiometricResult>
    unlock(): Promise<BiometricUnlockResult>
    clear(): Promise<BiometricResult>
  }
  onThemeToggle(listener: () => void): void
  onRouteChange(listener: (name: string) => void): void
}
