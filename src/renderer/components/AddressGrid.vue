<script setup lang="ts">
import { computed } from 'vue'
import { groupAddress, toChecksumQAddress } from '@/helpers/address'

// The same layout Latch uses for a full address: the "Q" prefix, then the 128
// hex characters as a 4 × 4 grid of 8-character groups, so the address on this
// screen can be compared with the one on the phone group by group.
// `wide` keeps the same groups but lays them out as 2 rows of 8 where the
// window has room, for places where four rows take too much height.
const props = defineProps<{ address: string | undefined | null; wide?: boolean }>()

const checksummed = computed(() => toChecksumQAddress(props.address))
const prefix = computed(() => checksummed.value.slice(0, 1))
// groupAddress puts the "Q" on the first group; it is shown separately here.
const groups = computed(() => groupAddress(checksummed.value, 8).map((g, i) => (i === 0 ? g.slice(1) : g)))
</script>

<template>
  <div
    v-if="checksummed"
    class="inline-grid grid-cols-[1ch_auto] gap-x-3 font-mono leading-relaxed text-left"
    role="img"
    :aria-label="checksummed"
  >
    <span class="text-[var(--accent-color)]" aria-hidden="true">{{ prefix }}</span>
    <span class="grid grid-cols-4 gap-x-2 gap-y-0.5" :class="{ 'lg:grid-cols-8': wide }" aria-hidden="true">
      <span v-for="(group, i) in groups" :key="i" class="whitespace-nowrap">{{ group }}</span>
    </span>
  </div>
</template>
