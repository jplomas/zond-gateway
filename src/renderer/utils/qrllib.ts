/**
 * Waits for QRLLIB to be fully loaded and initialized
 * @param callback - Function to call when QRLLIB is ready
 * @returns void
 */
export const waitForQRLLIB = (callback: () => void): void => {
  setTimeout(() => {
    // Test if QRLLIB is loaded by checking for all required functions
    if (
      window.QRLLIB &&
      typeof window.QRLLIB.str2bin === 'function' &&
      typeof window.QRLLIB.Xmss === 'function' &&
      typeof window.QRLLIB.Uint8Vector === 'function' &&
      typeof window.QRLLIB.Xmss.fromParameters === 'function'
    ) {
      console.log('QRLLIB is fully initialized with all required functions')
      callback()
    } else {
      console.log('Waiting for QRLLIB initialization...', {
        QRLLIB: !!window.QRLLIB,
        str2bin: typeof window.QRLLIB?.str2bin,
        Xmss: typeof window.QRLLIB?.Xmss,
        Uint8Vector: typeof window.QRLLIB?.Uint8Vector,
        fromParameters: typeof window.QRLLIB?.Xmss?.fromParameters,
      })

      waitForQRLLIB(callback)
    }
  }, 100)
}

/**
 * Converts a Uint8Array to a QRLLIB Uint8Vector
 * @param arr - The Uint8Array to convert
 * @returns A QRLLIB Uint8Vector
 */
export const toUint8Vector = (arr: Uint8Array): any => {
  const vec = new window.QRLLIB.Uint8Vector()
  for (let i = 0; i < arr.length; i++) {
    vec.push_back(arr[i])
  }
  return vec
}

/**
 * Initializes QRLLIB and returns a promise that resolves when it's ready
 * @returns Promise that resolves when QRLLIB is ready
 */
export const initializeQRLLIB = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    // Set a timeout to prevent infinite waiting
    const timeout = setTimeout(() => {
      const missingFunctions = []
      if (!window.QRLLIB) missingFunctions.push('QRLLIB')
      if (!window.QRLLIB?.str2bin) missingFunctions.push('str2bin')
      if (!window.QRLLIB?.Xmss) missingFunctions.push('Xmss')
      if (!window.QRLLIB?.Uint8Vector) missingFunctions.push('Uint8Vector')
      if (!window.QRLLIB?.Xmss?.fromParameters)
        missingFunctions.push('Xmss.fromParameters')

      reject(
        new Error(
          `QRLLIB initialization timed out. Missing functions: ${missingFunctions.join(', ')}`
        )
      )
    }, 30000) // 30 second timeout

    waitForQRLLIB(() => {
      clearTimeout(timeout)
      resolve()
    })
  })
}
