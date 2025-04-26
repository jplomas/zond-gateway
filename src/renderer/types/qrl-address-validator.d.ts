declare module '@theqrl/validate-qrl-address' {
  interface QRLAddressInfo {
    result: boolean
    error?: string
    sig?: {
      type: string
      result: boolean
      message: string
      height: number
      number: number
    }
    hash?: {
      message: string
      result: boolean
      function: string
    }
  }

  export function version(): string
  export function hexString(q: string): QRLAddressInfo
}
