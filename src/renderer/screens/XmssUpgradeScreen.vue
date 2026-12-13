<template>
  <div class="max-w-2xl mx-auto">
    <h1 class="text-2xl font-semibold tracking-tight text-text-primary mb-2">XMSS Upgrade</h1>
    <p class="text-text-secondary text-sm mb-8 text-pretty">
      Migration path from QRL v1.0 to QRL v2.0.
    </p>

    <div class="rounded-card border border-border-color overflow-hidden">
      <div class="px-5 py-8 text-center space-y-4">
        <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)]">
          <ShieldCheck class="w-6 h-6" />
        </div>
        <div class="space-y-2">
          <h2 class="text-lg font-semibold text-text-primary text-balance">Coming at launch</h2>
          <p class="text-text-secondary text-sm text-pretty max-w-[52ch] mx-auto">
            When QRL v2.0 goes live, this screen will guide you through migrating funds from a v1.0 address.
          </p>
        </div>
        <div class="inline-flex items-center gap-2 text-xs text-text-secondary">
          <Info class="w-3.5 h-3.5" />
          No action is required from you yet.
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ShieldCheck, Info } from 'lucide-vue-next'
</script>
