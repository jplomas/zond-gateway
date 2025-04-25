/**
 * Shortens a QRL address for display purposes
 * @param address The full QRL address
 * @param maxLength The maximum length of the shortened address
 * @returns Shortened address in format Q[first 2 hex chars]...[last 8 hex chars]
 */
export const shortenAddress = (address: string, maxLength?: number): string => {
  if (!address) return ''

  // Always take 5 characters from the left side
  const leftChars = 5
  const ellipsis = '...'

  if (maxLength) {
    // Calculate remaining characters for the right side
    const rightChars = maxLength - leftChars - ellipsis.length
    if (address.length <= maxLength) return address
    return `${address.slice(0, leftChars)}${ellipsis}${address.slice(-rightChars)}`
  }

  // Default behavior: show 5 chars from left and 8 from right
  return `${address.slice(0, leftChars)}${ellipsis}${address.slice(-8)}`
}
