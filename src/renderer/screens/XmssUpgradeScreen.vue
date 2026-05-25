<template>
  <div class="max-w-2xl mx-auto">
    <h1 class="text-2xl font-semibold tracking-tight text-text-primary mb-2">XMSS Upgrade</h1>
    <p class="text-text-secondary text-sm mb-8 text-pretty">
      Migration path from QRL v1.0 (XMSS) addresses to QRL v2.0 (ML-DSA-87).
    </p>

    <div class="rounded-card border border-border-color overflow-hidden">
      <div class="px-5 py-8 text-center space-y-4">
        <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)]">
          <ShieldCheck class="w-6 h-6" />
        </div>
        <div class="space-y-2">
          <h2 class="text-lg font-semibold text-text-primary text-balance">Coming at launch</h2>
          <p class="text-text-secondary text-sm text-pretty max-w-[52ch] mx-auto">
            When QRL v2.0 goes live, this screen will guide you through migrating funds
            from your existing XMSS (QRL v1.0) addresses to post-quantum ML-DSA-87
            addresses on QRL v2.0. You'll sign once with your XMSS key, prove ownership
            of the new ML-DSA-87 address, and broadcast a one-shot migration transaction.
          </p>
        </div>
        <div class="inline-flex items-center gap-2 text-xs text-text-secondary">
          <Info class="w-3.5 h-3.5" />
          No action is required from you yet.
        </div>
      </div>
    </div>

    <section class="mt-8 rounded-card border border-border-color overflow-hidden">
      <h2 class="px-5 pt-4 pb-3 text-xs font-medium uppercase tracking-wide text-text-secondary">What this will cover</h2>
      <ul role="list" class="text-sm">
        <li class="border-t border-border-color/70 px-5 py-3 flex items-start gap-3">
          <span class="mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)] text-[10px] font-semibold tabular-nums shrink-0">1</span>
          <div class="min-w-0">
            <div class="text-text-primary font-medium">Detect XMSS balances</div>
            <p class="text-text-secondary text-xs text-pretty">Connect or paste your QRL v1.0 address — the app reads the remaining one-time signatures and balance.</p>
          </div>
        </li>
        <li class="border-t border-border-color/70 px-5 py-3 flex items-start gap-3">
          <span class="mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)] text-[10px] font-semibold tabular-nums shrink-0">2</span>
          <div class="min-w-0">
            <div class="text-text-primary font-medium">Bind a QRL v2.0 destination</div>
            <p class="text-text-secondary text-xs text-pretty">Pick the ML-DSA-87 address that should receive the migrated balance. The address is derived locally; the seed never leaves your device.</p>
          </div>
        </li>
        <li class="border-t border-border-color/70 px-5 py-3 flex items-start gap-3">
          <span class="mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)] text-[10px] font-semibold tabular-nums shrink-0">3</span>
          <div class="min-w-0">
            <div class="text-text-primary font-medium">Sign &amp; broadcast</div>
            <p class="text-text-secondary text-xs text-pretty">A single XMSS signature authorises the move. The protocol-level migration tx burns the v1 balance and credits the v2 address.</p>
          </div>
        </li>
        <li class="border-t border-border-color/70 px-5 py-3 flex items-start gap-3">
          <span class="mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)] text-[10px] font-semibold tabular-nums shrink-0">4</span>
          <div class="min-w-0">
            <div class="text-text-primary font-medium">Confirm on QRL v2.0</div>
            <p class="text-text-secondary text-xs text-pretty">Watch the destination balance appear in your address book once the migration finalises.</p>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ShieldCheck, Info } from 'lucide-vue-next'
</script>
