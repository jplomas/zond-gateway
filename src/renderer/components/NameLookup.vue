<script setup lang="ts">
import { ref, watch } from 'vue'
import { resolveName } from '@/helpers/contracts'
import { getChainId, callContract } from '@/helpers/rpc'
import { toChecksumQAddress, toQAddress } from '@/helpers/address'
import { useNetworkStore } from '@/stores/network'

const props = defineProps<{ owner: string }>()
const emit = defineEmits<{ select: [address: string] }>()
const network = useNetworkStore()
const name = ref('')
const registry = ref('')
const result = ref('')
const error = ref('')
const busy = ref(false)
let revision = 0
watch([() => network.chainId, () => network.getApiUrl(), () => props.owner], () => {
  registry.value = localStorage.getItem('qrl-registry:' + network.chainId) || ''
  revision++
  result.value = error.value = ''
}, { immediate: true })
watch([name, registry], () => {
  revision++
  result.value = error.value = ''
})
async function lookup() {
  const current = revision
  const api = network.getApiUrl()
  const chain = network.chainId
  const owner = props.owner
  busy.value = true
  result.value = error.value = ''
  try {
    const address = toQAddress(registry.value)
    const query = name.value
    if (await getChainId(api) !== chain) throw Error('RPC network mismatch.')
    const resolved = await resolveName((to, data) => callContract(api, owner, to, data), address, query)
    if (current !== revision) return
    localStorage.setItem('qrl-registry:' + chain, toChecksumQAddress(address))
    result.value = resolved
  } catch (e) {
    if (current === revision) error.value = e instanceof Error ? e.message : 'Name lookup failed.'
  } finally { busy.value = false }
}
</script>

<template>
  <details class="text-sm mt-2">
    <summary class="cursor-pointer">Look up a QRNS name</summary>
    <fieldset class="space-y-2 my-3 min-w-0" :disabled="busy">
      <p>Use a trusted registry for chain {{ network.chainId }}. Verify the result before using it.</p>
      <input v-model.trim="registry" aria-label="QRNS registry" placeholder="Registry contract address" class="w-full p-2 rounded-button bg-input-bg border border-input-border" />
      <input v-model.trim="name" aria-label="QRNS name" placeholder="alice.qrl" class="w-full p-2 rounded-button bg-input-bg border border-input-border" @keydown.enter.prevent="lookup" />
      <button type="button" class="border border-border-color rounded-button p-2" @click="lookup">{{ busy ? 'Looking up…' : 'Resolve name' }}</button>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-if="result" class="font-mono text-xs break-all">{{ result }}</p>
      <button v-if="result" type="button" class="border border-border-color rounded-button p-2" @click="emit('select', result)">Use this address</button>
    </fieldset>
  </details>
</template>
