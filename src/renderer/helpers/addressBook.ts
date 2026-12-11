import type { WalletItem } from '@/types/wallet'

// How the Address Book is ordered and (optionally) split into sections. Stored
// in the settings store and applied to the sidebar and the Wallets screen.
export type AddressBookSort = 'name-asc' | 'name-desc' | 'balance-desc' | 'balance-asc'
export type AddressBookGrouping = 'together' | 'separate'

export const ADDRESS_BOOK_SORTS: AddressBookSort[] = [
  'name-asc',
  'name-desc',
  'balance-desc',
  'balance-asc',
]

export const ADDRESS_BOOK_GROUPINGS: AddressBookGrouping[] = ['together', 'separate']

// Watch-only ("tracked") entries have no signing key proven at add time. An
// entry saved before this flag existed has `watchOnly` undefined and is treated
// as owned/imported — the dominant path historically.
export const isWatchOnly = (wallet: WalletItem): boolean => wallet.watchOnly === true

const nameKey = (wallet: WalletItem): string => (wallet.name || '').toLowerCase()
const balanceKey = (wallet: WalletItem): number =>
  typeof wallet.balance === 'number' && Number.isFinite(wallet.balance) ? wallet.balance : 0

// Returns a new sorted array; never mutates the input.
export function sortWallets(wallets: WalletItem[], sort: AddressBookSort): WalletItem[] {
  const copy = [...wallets]
  switch (sort) {
    case 'name-desc':
      return copy.sort((a, b) => nameKey(b).localeCompare(nameKey(a)))
    case 'balance-desc':
      return copy.sort((a, b) => balanceKey(b) - balanceKey(a))
    case 'balance-asc':
      return copy.sort((a, b) => balanceKey(a) - balanceKey(b))
    case 'name-asc':
    default:
      return copy.sort((a, b) => nameKey(a).localeCompare(nameKey(b)))
  }
}

export interface AddressBookSection {
  key: string
  label: string
  items: WalletItem[]
}

// Ordered sections for rendering. With 'together' it's a single unlabeled
// section; with 'separate' it's "My Wallets" then "Watching" (each omitted when
// empty), sorted within each group.
export function addressBookSections(
  wallets: WalletItem[],
  sort: AddressBookSort,
  grouping: AddressBookGrouping
): AddressBookSection[] {
  const ordered = sortWallets(wallets, sort)
  if (grouping !== 'separate') {
    return [{ key: 'all', label: '', items: ordered }]
  }
  const sections: AddressBookSection[] = []
  const owned = ordered.filter(w => !isWatchOnly(w))
  const watched = ordered.filter(isWatchOnly)
  if (owned.length) sections.push({ key: 'owned', label: 'My Wallets', items: owned })
  if (watched.length) sections.push({ key: 'watched', label: 'Watching', items: watched })
  return sections
}
