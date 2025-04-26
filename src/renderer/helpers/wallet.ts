/**
 * Validates if a string is a valid hexseed
 * @param hexseed The hexseed to validate
 * @returns boolean indicating if the hexseed is valid
 */
export function validateHexseed(hexseed: string): boolean {
  // Remove any whitespace and convert to lowercase
  const cleanHexseed = hexseed.trim().toLowerCase()

  // Check if it's a valid hex string
  if (!/^[0-9a-f]+$/.test(cleanHexseed)) {
    return false
  }

  // Check if the length is appropriate for a hexseed
  // A typical hexseed is 1024 characters (512 bytes)
  return cleanHexseed.length === 1024
}

/**
 * Validates if a string is a valid mnemonic phrase
 * @param mnemonic The mnemonic phrase to validate
 * @returns boolean indicating if the mnemonic is valid
 */
export function validateMnemonic(mnemonic: string): boolean {
  // Split the mnemonic into words and clean each word
  const words = mnemonic
    .trim()
    .split(/\s+/)
    .map(word => word.trim())
    .filter(word => word.length > 0)

  // Check if we have the correct number of words
  // A typical mnemonic phrase has 24 words
  if (words.length !== 24) {
    return false
  }

  // Check if all words are lowercase and contain only letters
  return words.every(word => /^[a-z]+$/.test(word))
}
