declare global {
  interface Window {
    QRLLIB: {
      str2bin: (str: string) => Uint8Array
      // Add other QRLLIB functions as needed
    }
  }
}

// QRLLIB is loaded as a global variable through a script tag
declare const QRLLIB: Window['QRLLIB'] | undefined
