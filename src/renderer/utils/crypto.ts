const ALGORITHM = 'AES-CTR'
const KEY_LENGTH = 256
const IV_LENGTH = 16 // CTR uses 16 bytes for IV
const COUNTER_LENGTH = 16 // Full block counter

async function getKey(password: string): Promise<CryptoKey> {
  try {
    // Convert password to ArrayBuffer
    const encoder = new TextEncoder()
    const passwordBuffer = encoder.encode(password)

    // Use SHA-256 to hash the password directly
    const hashBuffer = await crypto.subtle.digest('SHA-256', passwordBuffer)

    // Import the hash as a key
    return crypto.subtle.importKey(
      'raw',
      hashBuffer,
      { name: ALGORITHM, length: KEY_LENGTH },
      false,
      ['encrypt', 'decrypt']
    )
  } catch (err) {
    console.error('Key derivation error:', err)
    throw err
  }
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  try {
    // Remove any whitespace and check if it's valid base64
    const cleanBase64 = base64.trim().replace(/\s+/g, '')
    if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
      throw new Error('Invalid base64 string')
    }

    const binaryString = atob(cleanBase64)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    return bytes.buffer
  } catch (err) {
    console.error('Base64 conversion error:', err)
    throw new Error(
      `Failed to convert base64 to ArrayBuffer: ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  try {
    const bytes = new Uint8Array(buffer)
    let binary = ''
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i])
    }
    return btoa(binary)
  } catch (err) {
    console.error('ArrayBuffer to base64 error:', err)
    throw err
  }
}

export const aes256 = {
  async encrypt(text: string, password: string): Promise<string> {
    try {
      const key = await getKey(password)
      const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH))
      const encoder = new TextEncoder()
      const data = encoder.encode(text)

      console.log('Encrypting with:', {
        key,
        iv: Array.from(iv),
        dataLength: data.length,
        algorithm: ALGORITHM,
      })

      const encrypted = await crypto.subtle.encrypt(
        {
          name: ALGORITHM,
          counter: iv,
          length: COUNTER_LENGTH,
        },
        key,
        data
      )

      // Combine IV and encrypted data
      const result = new Uint8Array(IV_LENGTH + encrypted.byteLength)
      result.set(iv)
      result.set(new Uint8Array(encrypted), IV_LENGTH)

      return arrayBufferToBase64(result.buffer)
    } catch (err) {
      console.error('Encryption error:', err)
      throw new Error(
        `Failed to encrypt data: ${err instanceof Error ? err.message : String(err)}`
      )
    }
  },

  async decrypt(encryptedText: string, password: string): Promise<string> {
    try {
      const key = await getKey(password)

      // Convert base64 to ArrayBuffer
      const encryptedBuffer = base64ToArrayBuffer(encryptedText)
      const encryptedArray = new Uint8Array(encryptedBuffer)

      // Extract IV and encrypted data
      const iv = encryptedArray.slice(0, IV_LENGTH)
      const encrypted = encryptedArray.slice(IV_LENGTH)

      console.log('Decrypting with:', {
        key,
        iv: Array.from(iv),
        encryptedLength: encrypted.length,
        algorithm: ALGORITHM,
      })

      const decrypted = await crypto.subtle.decrypt(
        {
          name: ALGORITHM,
          counter: iv,
          length: COUNTER_LENGTH,
        },
        key,
        encrypted
      )

      const decoder = new TextDecoder()
      return decoder.decode(decrypted)
    } catch (err) {
      console.error('Decryption error:', err)
      throw new Error(
        `Failed to decrypt data: ${err instanceof Error ? err.message : String(err)}`
      )
    }
  },
}

// Utility: Convert decimal to 8-bit binary array (LSB first)
export function decimalToBinary(decimal: number): number[] {
  const bin = []
  for (let i = 0; i < 8; i++) {
    bin.push((decimal >> i) & 1)
  }
  return bin
}
