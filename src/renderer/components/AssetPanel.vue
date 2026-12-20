<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { toQAddress, toChecksumQAddress, shortenAddress } from '@/helpers/address'
import { callContract, getChainId } from '@/helpers/rpc'
import { decodeResult, encodeCall, formatUnits, inspectAsset, parseUnits, transfer,
  nftMetadata, remoteUrl, type NFT, type Asset, type AssetKind, type AssetTransfer } from '@/helpers/contracts'
import NameLookup from './NameLookup.vue'
import { useWalletStore } from '@/stores/wallet'

// Parent remounts the panel whenever the account or network changes.
const props = defineProps<{ owner: string; chain: string; endpoint: string }>()
const emit = defineEmits<{ change: [value: AssetTransfer | null] }>()
const wallets = useWalletStore()
const owner = toQAddress(props.owner)
let active = true
onUnmounted(() => { active = false })
type Entry = Pick<Asset, 'contract' | 'kind'>
const entries = computed(() => wallets.getByAddress(owner)?.assets?.filter(e => e.chain === props.chain) ?? [])
const selected = ref<Asset>()
const contract = ref('')
const kind = ref<AssetKind>('QRC-20')
const recipient = ref('')
const amount = ref('')
const busy = ref(false)
const error = ref('')
const items = ref<NFT[]>([])
const offset = ref(0)
const nft = ref<NFT>()
const read = (to: string, data: string) => callContract(props.endpoint, owner, to, data)

async function run(action: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    if (await getChainId(props.endpoint) !== props.chain) throw Error('RPC network mismatch.')
    await action()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not read contract.'
  } finally { busy.value = false }
}

function save(list: Entry[]) {
  const wallet = wallets.getByAddress(owner)
  if (!wallet || !active) return
  const otherChains = (wallet.assets ?? []).filter(e => e.chain !== props.chain)
  const assets = [...otherChains, ...list.map(({ kind, contract }) => ({ kind, contract, chain: props.chain }))]
  wallets.updateWallet(wallet.id, { assets })
}

function select(entry: Entry) {
  selected.value = undefined
  amount.value = recipient.value = ''
  items.value = []
  offset.value = 0
  nft.value = undefined
  void run(async () => {
    const address = toQAddress(entry.contract)
    const asset = await inspectAsset(read, address, entry.kind, owner)
    if (!entries.value.some(e => e.contract === address && e.kind === entry.kind))
      save([...entries.value, { contract: address, kind: entry.kind }])
    selected.value = asset
    contract.value = ''
    if (asset.enumerable) await page(asset, 0)
  })
}

function remove(asset: Entry) {
  save(entries.value.filter(e => e.contract !== asset.contract || e.kind !== asset.kind))
  selected.value = undefined
  error.value = ''
}

async function page(asset: Asset, start: number) {
  const count = Math.min(8, Number(asset.balance - BigInt(start)))
  const ids = await Promise.all(Array.from({ length: count }, async (_, i) =>
    decodeResult('uint256', await read(asset.contract, encodeCall('tokenOfOwnerByIndex(address,uint256)', [owner, start + i])))))
  items.value = await Promise.all(ids.map(id => metadata(asset, id)))
  for (const item of items.value) void loadMedia(item, false)
  amount.value = ''
  nft.value = undefined
  offset.value = start
}

async function metadata(asset: Asset, id: string) {
  try {
    const raw = await read(asset.contract, encodeCall('tokenURI(uint256)', [id]))
    return nftMetadata(id, decodeResult('string', raw))
  } catch { return { id, uri: '' } }
}

async function loadMedia(item: NFT, ask: boolean) {
  const bridge = window.zond
  if (!bridge || !active || item.mediaStatus === 'loading') return
  const metadataUrl = remoteUrl(item.uri)
  if (!item.remoteImage && !metadataUrl) return
  const requestingImage = !!item.remoteImage
  item.mediaStatus = 'loading'
  try {
    if (!item.remoteImage && metadataUrl) {
      const reply = await bridge.nftMedia(metadataUrl, 'metadata', ask)
      if (reply.status !== 'loaded') {
        if (reply.status === 'permission') item.mediaHost = reply.host
        item.mediaStatus = reply.status
        return
      }
      item.mediaHost = undefined
      Object.assign(item, nftMetadata(item.id, item.uri, reply.data))
    }
    if (active && item.remoteImage) {
      // A different host needs a separate click, even if metadata was approved.
      const reply = await bridge.nftMedia(item.remoteImage, 'image', ask && requestingImage)
      if (reply.status !== 'loaded') {
        if (reply.status === 'permission') item.mediaHost = reply.host
        item.mediaStatus = reply.status
        return
      }
      item.image = reply.data
    }
    item.mediaStatus = undefined
  } catch { item.mediaStatus = 'failed' }
}

function inspect(asset: Asset, input: string) {
  amount.value = input
  nft.value = undefined
  void run(async () => {
    const id = parseUnits(input, 0).toString()
    const raw = await read(asset.contract, encodeCall('ownerOf(uint256)', [id]))
    if (toQAddress(decodeResult('address', raw)) !== owner) throw Error('This wallet does not own that NFT.')
    const cached = items.value.find(item => item.id === id)
    nft.value = cached ?? await metadata(asset, id)
    if (!cached) void loadMedia(nft.value, false)
  })
}

const result = computed(() => {
  const asset = selected.value
  if (!asset || busy.value || !recipient.value || !amount.value) return null
  if (asset.kind === 'QRC-721' && nft.value?.id !== amount.value) return null
  try {
    return { ...transfer(asset, owner, recipient.value, amount.value), sender: owner, chain: props.chain, endpoint: props.endpoint }
  } catch (e) { return e instanceof Error ? e.message : 'Invalid transfer.' }
})
watch(result, value => emit('change', typeof value === 'string' ? null : value), { immediate: true })
onMounted(() => {
  if (entries.value.length) select(entries.value[0])
})
</script>

<template>
  <fieldset :disabled="busy" class="assets min-w-0 space-y-4 rounded-card border border-border-color p-4 text-sm">
    <div v-if="entries.length" class="flex flex-wrap gap-2">
      <div v-for="e in entries" :key="e.kind + e.contract" class="flex gap-1">
      <button type="button" @click="select(e)"
        :aria-pressed="selected?.contract === e.contract && selected.kind === e.kind">
        {{ e.kind }} · {{ shortenAddress(e.contract) }}
      </button>
      <button type="button" :aria-label="'Forget ' + e.contract" title="Forget contract" @click="remove(e)">×</button>
      </div>
    </div>
    <div class="flex flex-wrap gap-2">
      <select v-model="kind" aria-label="Asset type"><option>QRC-20</option><option>QRC-721</option></select>
      <input v-model.trim="contract" class="min-w-0 flex-1" aria-label="Contract address" placeholder="Contract address" />
      <button type="button" :disabled="!contract" @click="select({ contract, kind })">Import</button>
    </div>
    <p v-if="busy" role="status">Reading contract…</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <template v-if="selected">
      <div class="flex flex-wrap items-center gap-2">
        <strong class="flex-1 break-all">{{ selected.name || selected.kind }}</strong>
        <button type="button" @click="select(selected)">Refresh</button>
      </div>
      <p class="break-all font-mono text-xs">{{ toChecksumQAddress(selected.contract) }}</p>
      <p class="text-xl break-all">{{ formatUnits(selected.balance, selected.decimals) }} {{ selected.symbol }}</p>
      <label v-if="selected.kind === 'QRC-20'">Token amount
        <input v-model="amount" inputmode="decimal" placeholder="0" />
      </label>
      <template v-else>
        <div v-if="selected.enumerable" class="flex flex-wrap gap-2">
          <button v-if="offset" type="button" @click="run(() => page(selected!, offset - 8))">Previous</button>
          <button v-for="item in items" :key="item.id" type="button" class="break-all max-w-48" @click="inspect(selected, item.id)">
            <img v-if="item.image" class="size-24 object-contain" :src="item.image" alt="" />
            <span>#{{ item.id }}</span> {{ item.title }}
          </button>
          <button v-if="offset + items.length < selected.balance && items.length" type="button" @click="run(() => page(selected!, offset + 8))">Next</button>
        </div>
        <label>Token ID<input v-model="amount" inputmode="numeric" @input="nft = undefined" /></label>
        <button type="button" @click="inspect(selected, amount)">Check ownership</button>
        <div v-if="nft" class="break-all">
          <img v-if="nft.image" :src="nft.image" class="max-h-48" alt="NFT artwork" />
          Owned · #{{ nft.id }} {{ nft.title }}
          <p v-if="nft.description">{{ nft.description }}</p>
          <p v-for="(attr, i) in nft.attributes" :key="i">{{ attr }}</p>
          <div v-if="nft.mediaStatus" class="my-2 text-text-secondary" role="status">
            <p v-if="nft.mediaStatus === 'loading'">Checking NFT media…</p>
            <template v-else>
              <p v-if="nft.mediaStatus === 'denied'">External media declined.</p>
              <p v-if="nft.mediaStatus === 'failed'">External media unavailable or unsupported.</p>
              <button v-if="nft.mediaHost" type="button" @click="loadMedia(nft, true)">
                Load {{ nft.remoteImage ? 'artwork' : 'metadata' }} from {{ nft.mediaHost }}
              </button>
            </template>
          </div>
          <details v-if="nft.uri"><summary>Token URI</summary><p class="max-h-32 overflow-auto">{{ nft.uri }}</p></details>
        </div>
      </template>
      <label>Asset recipient<input v-model.trim="recipient" list="asset-contacts" placeholder="Q address" /></label>
      <NameLookup :owner="owner" @select="recipient = $event" />
      <datalist id="asset-contacts"><option v-for="w in wallets.wallets" :key="w.id" :value="toChecksumQAddress(w.address)">{{ w.name }}</option></datalist>
      <p v-if="typeof result === 'string'" role="alert">{{ result }}</p>
      <p class="text-text-secondary">Names and symbols come from the contract. Verify its address before signing.</p>
    </template>
  </fieldset>
</template>

<style scoped>
.assets :is(input, button, select) {
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 8px;
  padding: .55rem .75rem;
}
.assets label, .assets label input { display: block; width: 100%; }
.assets label input { margin-top: .35rem; }
.assets button:is(:hover, [aria-pressed=true]) { border-color: var(--accent-color); }
.assets button:disabled { opacity: .5; }
</style>
