<template>
  <div class="max-w-2xl mx-auto space-y-8">
    <h1 class="text-2xl font-semibold tracking-tight text-text-primary">Settings</h1>

    <div
      v-if="biometricRemovalError"
      role="alert"
      class="rounded-card border border-[var(--color-brand-danger)]/40 bg-[var(--color-brand-danger-soft)] p-4 flex items-start justify-between gap-4 text-sm text-[var(--color-brand-danger-hover)]"
    >
      <p class="text-pretty">
        A Touch ID credential is still stored in the macOS keychain and could not be removed
        ({{ biometricRemovalError }}). It holds an app password that should no longer be kept.
      </p>
      <button
        type="button"
        @click="retryBiometricRemoval"
        :disabled="biometricBusy"
        class="shrink-0 px-3 py-1.5 rounded-button border border-[var(--color-brand-danger)]/40 hover:bg-[var(--color-brand-danger)]/10 text-xs font-medium whitespace-nowrap disabled:opacity-50"
      >
        {{ biometricBusy ? 'Removing…' : 'Retry removal' }}
      </button>
    </div>

    <section class="rounded-card border border-border-color overflow-hidden">
      <h2 class="px-5 pt-4 pb-3 text-xs font-medium uppercase tracking-wide text-text-secondary">Appearance</h2>

      <div class="border-t border-border-color/70 px-5 py-4 flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-text-primary font-medium text-sm">Wallet QR Code</div>
          <div class="text-text-secondary text-xs text-pretty">Show the address QR code on each wallet's page. When off, it is still available from Receive.</div>
        </div>
        <button
          type="button"
          @click="settingsStore.toggleWalletQrCode"
          class="relative inline-flex h-5 w-9 items-center rounded-full transition-colors shrink-0"
          :class="[
            settingsStore.showWalletQrCode
              ? 'bg-[var(--button-primary-bg)]'
              : 'bg-bg-primary border border-border-color'
          ]"
          :aria-pressed="settingsStore.showWalletQrCode"
        >
          <span
            class="inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform"
            :class="[
              settingsStore.showWalletQrCode ? 'translate-x-5' : 'translate-x-0.5'
            ]"
          />
        </button>
      </div>

      <div class="border-t border-border-color/70 px-5 py-4">
        <div class="text-text-primary font-medium text-sm">Address icon</div>
        <div class="text-text-secondary text-xs text-pretty">
          The picture drawn from each address. Zondicon is the default and the most distinctive. Whichever icon
          you choose, it is only a quick visual aid: always check the full address, character by character,
          before sending.
        </div>
        <div class="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Address icon style">
          <!-- Native radios: arrow keys move and select within the group. -->
          <label
            v-for="option in IDENTICON_STYLES"
            :key="option"
            class="flex flex-col items-center gap-1.5 rounded-button border px-3 py-2 text-xs transition-colors cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--accent-color)]"
            :class="settingsStore.identiconStyle === option
              ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/10 text-text-primary'
              : 'border-border-color text-text-secondary hover:text-text-primary hover:bg-bg-secondary'"
          >
            <input
              type="radio"
              name="identicon-style"
              class="sr-only"
              :value="option"
              :checked="settingsStore.identiconStyle === option"
              @change="chooseIdenticonStyle(option, $event)"
            />
            <Identicon :hex="identiconPreviewHex" :size="40" :variant="option" />
            {{ IDENTICON_STYLE_LABELS[option] }}
          </label>
        </div>
      </div>

      <div class="border-t border-border-color/70 px-5 py-4 flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-text-primary font-medium text-sm">Theme</div>
          <div class="text-text-secondary text-xs">Choose your preferred theme</div>
        </div>
        <div class="inline-grid grid-cols-[1fr_--spacing(8)]">
          <select
            v-model="selectedTheme"
            @change="handleThemeChange"
            class="col-span-full row-start-1 appearance-none pr-8 bg-input-bg text-input-text border border-input-border rounded-button px-3 py-1.5 text-sm"
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System</option>
          </select>
          <ChevronDown class="pointer-events-none col-start-2 row-start-1 place-self-center w-4 h-4 text-text-secondary" />
        </div>
      </div>
    </section>

    <section class="rounded-card border border-border-color overflow-hidden">
      <h2 class="px-5 pt-4 pb-3 text-xs font-medium uppercase tracking-wide text-text-secondary">Address Book</h2>

      <div class="border-t border-border-color/70 px-5 py-4 flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-text-primary font-medium text-sm">Grouping</div>
          <div class="text-text-secondary text-xs text-pretty">Keep every address in one list, or split owned wallets from watch-only ones</div>
        </div>
        <div class="inline-grid grid-cols-[1fr_--spacing(8)]">
          <select
            v-model="addressBookGrouping"
            class="col-span-full row-start-1 appearance-none pr-8 bg-input-bg text-input-text border border-input-border rounded-button px-3 py-1.5 text-sm"
          >
            <option value="together">All together</option>
            <option value="separate">My Wallets &amp; Watching</option>
          </select>
          <ChevronDown class="pointer-events-none col-start-2 row-start-1 place-self-center w-4 h-4 text-text-secondary" />
        </div>
      </div>

      <div class="border-t border-border-color/70 px-5 py-4 flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-text-primary font-medium text-sm">Sort order</div>
          <div class="text-text-secondary text-xs text-pretty">How addresses are ordered in the sidebar and Wallets list</div>
        </div>
        <div class="inline-grid grid-cols-[1fr_--spacing(8)]">
          <select
            v-model="addressBookSort"
            class="col-span-full row-start-1 appearance-none pr-8 bg-input-bg text-input-text border border-input-border rounded-button px-3 py-1.5 text-sm"
          >
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
            <option value="balance-desc">Balance high → low</option>
            <option value="balance-asc">Balance low → high</option>
          </select>
          <ChevronDown class="pointer-events-none col-start-2 row-start-1 place-self-center w-4 h-4 text-text-secondary" />
        </div>
      </div>
    </section>

    <section class="rounded-card border border-border-color overflow-hidden">
      <h2 class="px-5 pt-4 pb-3 text-xs font-medium uppercase tracking-wide text-text-secondary">Signing</h2>

      <div class="border-t border-border-color/70 px-5 py-4 flex items-center justify-between gap-4">
        <div class="min-w-0">
          <label for="default-signer" class="block text-text-primary font-medium text-sm">Default signer</label>
          <div class="text-text-secondary text-xs text-pretty">How a wallet signs the first time you send from it. After that each wallet remembers the signer it last used. Latch keeps private keys off this device.</div>
        </div>
        <div class="inline-grid grid-cols-[1fr_--spacing(8)]">
          <select
            id="default-signer"
            name="defaultSigner"
            v-model="defaultSigner"
            class="col-span-full row-start-1 appearance-none pr-8 bg-input-bg text-input-text border border-input-border rounded-button px-3 py-1.5 text-sm"
          >
            <option value="airgap">Offline phone (Latch)</option>
            <option value="file">Wallet file</option>
            <option value="paste">Paste secret</option>
          </select>
          <ChevronDown class="pointer-events-none col-start-2 row-start-1 place-self-center w-4 h-4 text-text-secondary" />
        </div>
      </div>
    </section>

    <section class="rounded-card border border-border-color overflow-hidden">
      <h2 class="px-5 pt-4 pb-3 text-xs font-medium uppercase tracking-wide text-text-secondary">General</h2>

      <div>

        <div v-for="setting in settings" :key="setting.title">
          <button
            @click="handleSettingClick(setting.title)"
            type="button"
            class="w-full text-left border-t border-border-color/70 px-5 py-4 flex flex-col hover:bg-[var(--nav-hover-bg)] transition-colors"
          >
            <div class="flex items-center justify-between w-full gap-4">
              <div class="min-w-0">
                <div class="text-text-primary font-medium text-sm">{{ setting.title }}</div>
                <div class="text-text-secondary text-xs text-pretty">{{ setting.description }}</div>
              </div>
              <div class="flex items-center gap-1.5 text-text-secondary shrink-0">
                <span class="text-xs font-medium">{{ setting.action }}</span>
                <ChevronDown
                  class="w-3.5 h-3.5 transition-transform duration-200"
                  :class="{
                    'rotate-180': (setting.title === 'Security' && isSecurityExpanded)
                      || (setting.title === 'Network Settings' && isNetworkExpanded)
                      || (setting.title === 'Debug Settings' && isDebugExpanded)
                      || (setting.title === 'Backup' && isBackupExpanded)
                  }"
                />
              </div>
            </div>

            <div v-if="isSecurityExpanded && setting.title === 'Security'" class="w-full mt-4 -mx-5 -mb-4 border-t border-border-color/70">
              <div class="flex justify-between items-center gap-4 px-5 py-3">
                <div class="min-w-0">
                  <div class="text-text-primary font-medium text-sm">Password Protection</div>
                  <div class="text-text-secondary text-xs">Set or change your wallet password</div>
                </div>
                <button
                  @click.stop="showPasswordModal = true"
                  type="button"
                  class="px-3 py-1.5 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button hover:bg-[var(--button-hover-bg)] transition-colors text-xs font-medium whitespace-nowrap"
                >
                  {{ passwordStore.hasPassword ? 'Change' : 'Set' }}
                </button>
              </div>

              <div v-if="passwordStore.hasPassword" class="border-t border-border-color/70 flex justify-between items-center gap-4 px-5 py-3">
                <div class="min-w-0">
                  <div class="text-text-primary font-medium text-sm">Clear Password</div>
                  <div class="text-text-secondary text-xs">Remove password protection</div>
                </div>
                <button
                  @click.stop="showClearPasswordModal = true"
                  type="button"
                  class="px-3 py-1.5 text-[var(--color-brand-danger)] hover:text-[var(--color-brand-danger-hover)] border border-[var(--color-brand-danger)]/30 hover:bg-[var(--color-brand-danger-soft)] rounded-button transition-colors text-xs font-medium whitespace-nowrap"
                >
                  Clear
                </button>
              </div>

              <div
                v-if="passwordStore.hasPassword && biometricSupported"
                class="border-t border-border-color/70 flex justify-between items-center gap-4 px-5 py-3"
              >
                <div class="min-w-0">
                  <div class="text-text-primary font-medium text-sm">Touch ID Unlock</div>
                  <div class="text-text-secondary text-xs text-pretty">
                    Held in the macOS keychain; only released after a Touch ID prompt.
                  </div>
                </div>
                <button
                  type="button"
                  @click.stop="toggleBiometric"
                  :disabled="biometricBusy"
                  class="px-3 py-1.5 rounded-button text-xs font-medium whitespace-nowrap transition-colors disabled:opacity-50"
                  :class="[
                    settingsStore.biometricEnabled
                      ? 'text-[var(--color-brand-danger)] hover:text-[var(--color-brand-danger-hover)] border border-[var(--color-brand-danger)]/30 hover:bg-[var(--color-brand-danger-soft)]'
                      : 'bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)]'
                  ]"
                >
                  {{ settingsStore.biometricEnabled ? 'Disable' : 'Enable' }}
                </button>
              </div>
            </div>

            <div v-if="isNetworkExpanded && setting.title === 'Network Settings'" class="w-full mt-4 -mx-5 -mb-4 border-t border-border-color/70 px-5 py-4 space-y-3" @click.stop>
              <div class="flex items-center gap-3">
                <input
                  type="radio"
                  id="mainnet"
                  name="network"
                  value="mainnet"
                  aria-disabled="true"
                  :checked="networkStore.networkType === 'mainnet'"
                  disabled
                  @click.stop
                  class="h-4 w-4 accent-[var(--color-brand-primary)]"
                />
                <label for="mainnet" class="text-sm font-medium text-text-secondary opacity-50 cursor-not-allowed" @click.stop>Mainnet</label>
              </div>
              <div class="flex items-center gap-3">
                <input
                  type="radio"
                  id="testnet"
                  name="network"
                  value="testnet"
                  :checked="networkStore.networkType === 'testnet'"
                  @change="selectNetwork('testnet')"
                  @click.stop
                  class="h-4 w-4 accent-[var(--color-brand-primary)]"
                />
                <label for="testnet" class="text-sm font-medium text-text-primary" @click.stop>Testnet</label>
              </div>
              <p v-if="networkStore.networkType === 'testnet'" class="text-xs text-text-secondary break-all">
                {{ TESTNET.name }} · Chain ID {{ Number(TESTNET.chainId) }} ({{ TESTNET.chainId }}) · {{ TESTNET.endpoint }}
              </p>
              <div class="flex items-center gap-3">
                <input
                  type="radio"
                  id="custom"
                  name="network"
                  value="custom"
                  :checked="networkStore.networkType === 'custom'"
                  @change="selectNetwork('custom')"
                  @click.stop
                  class="h-4 w-4 accent-[var(--color-brand-primary)]"
                />
                <label for="custom" class="text-sm font-medium text-text-primary" @click.stop>Custom</label>
              </div>
              <p v-if="networkStore.networkType === 'custom'" class="text-xs text-text-secondary">Enter both fields for your custom network. Mainnet is not available yet.</p>
              <div v-if="networkStore.networkType === 'custom'" class="w-full space-y-2" @click.stop>
                <label for="custom-chain-id" class="block text-sm font-medium text-text-primary">Chain ID</label>
                <input id="custom-chain-id" name="customChainId" v-model="draftChainId" type="text" placeholder="Decimal or 0x-prefixed hex" maxlength="80" spellcheck="false" autocomplete="off" class="w-full px-3 py-2 border border-input-border rounded-button bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]" />
                <label for="custom-rpc" class="block text-sm font-medium text-text-primary">RPC endpoint</label>
                <input
                  id="custom-rpc"
                  type="url"
                  name="customEndpoint"
                  aria-label="RPC endpoint"
                  placeholder="http://127.0.0.1:8545"
                  :value="draftEndpoint"
                  @input="onDraftEndpointInput"
                  @keydown.enter.prevent="endpointDirty && saveEndpoint()"
                  @click.stop
                  class="w-full px-3 py-2 border border-input-border rounded-button bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
                />
                <p v-if="networkDraftError" class="text-xs text-[var(--color-brand-danger)]" role="status">{{ networkDraftError }}</p>
                <div class="flex items-center justify-between gap-3">
                  <div class="min-w-0 flex-1">
                    <span
                      v-if="endpointTestStatus === 'testing'"
                      class="text-xs text-text-secondary inline-flex items-center gap-1.5"
                    >
                      <Loader class="w-3 h-3 animate-spin" />
                      Testing…
                    </span>
                    <span
                      v-else-if="endpointTestStatus === 'success'"
                      class="text-xs text-[var(--color-brand-success)] inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 class="w-3 h-3" />
                      {{ endpointTestMessage }}
                    </span>
                    <span
                      v-else-if="endpointTestStatus === 'failure'"
                      class="text-xs text-[var(--color-brand-danger)] truncate inline-flex items-center gap-1.5"
                      :title="endpointTestMessage"
                    >
                      <AlertCircle class="w-3 h-3 shrink-0" />
                      <span class="truncate">{{ endpointTestMessage }}</span>
                    </span>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      @click.stop="testEndpoint"
                      :disabled="!networkDraftValid || endpointTestStatus === 'testing'"
                      class="px-3 py-1.5 rounded-button text-xs font-medium border border-border-color text-text-primary hover:bg-[var(--nav-hover-bg)] disabled:opacity-50 transition-colors"
                    >
                      Test
                    </button>
                    <button
                      type="button"
                      @click.stop="saveEndpoint"
                      :disabled="!endpointDirty || !networkDraftValid"
                      class="px-3 py-1.5 rounded-button text-xs font-medium bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] hover:bg-[var(--button-hover-bg)] disabled:opacity-50 transition-colors"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="isBackupExpanded && setting.title === 'Backup'" class="w-full mt-4 -mx-5 -mb-4 border-t border-border-color/70">
              <div class="flex justify-between items-center gap-4 px-5 py-3">
                <div class="min-w-0">
                  <div class="text-text-primary font-medium text-sm">Create Backup</div>
                  <div class="text-text-secondary text-xs text-pretty">
                    Encrypted snapshot of your address book, settings, password, and history.
                  </div>
                </div>
                <button
                  @click.stop="openBackupModal"
                  type="button"
                  class="px-3 py-1.5 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-button hover:bg-[var(--button-hover-bg)] transition-colors text-xs font-medium whitespace-nowrap"
                >
                  Export
                </button>
              </div>

              <div class="border-t border-border-color/70 flex justify-between items-center gap-4 px-5 py-3">
                <div class="min-w-0">
                  <div class="text-text-primary font-medium text-sm">Restore Backup</div>
                  <div class="text-text-secondary text-xs text-pretty">
                    Replace current wallets and settings with a previous backup.
                  </div>
                </div>
                <button
                  @click.stop="openRestoreModal"
                  type="button"
                  class="px-3 py-1.5 rounded-button border border-border-color text-text-primary hover:bg-[var(--nav-hover-bg)] transition-colors text-xs font-medium whitespace-nowrap"
                >
                  Import
                </button>
              </div>
            </div>

            <div v-if="isDebugExpanded && setting.title === 'Debug Settings'" class="w-full mt-4 -mx-5 -mb-4 border-t border-border-color/70">
              <div class="flex items-center gap-4 px-5 py-3">
                <div class="min-w-0 flex-grow">
                  <div class="text-text-primary font-medium text-sm">Debug Mode</div>
                  <div class="text-text-secondary text-xs">Toggle API debug mode for testing</div>
                </div>
                <button
                  @click.stop="networkStore.toggleDebugMode"
                  type="button"
                  class="px-3 py-1.5 text-xs font-medium rounded-button border border-[var(--color-brand-warning)] text-[var(--color-brand-warning-hover)] hover:bg-[var(--color-brand-warning-soft)] transition-colors"
                >
                  {{ networkStore.isDebugMode ? 'ON' : 'OFF' }}
                </button>
              </div>

              <div class="border-t border-border-color/70 flex items-center gap-4 px-5 py-3">
                <div class="min-w-0 flex-grow">
                  <div class="text-text-primary font-medium text-sm">Clear Application State</div>
                  <div class="text-text-secondary text-xs">Reset the application to its initial state</div>
                </div>
                <button
                  @click.stop="handleSettingClick('Clear All Data')"
                  type="button"
                  class="px-3 py-1.5 text-xs font-medium text-[var(--color-brand-danger)] border border-[var(--color-brand-danger)]/30 rounded-button hover:bg-[var(--color-brand-danger-soft)] transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
          </button>
        </div>

      </div>
    </section>

    <section class="rounded-card border border-border-color overflow-hidden">
      <h2 class="px-5 pt-4 pb-3 text-xs font-medium uppercase tracking-wide text-text-secondary">External NFT media</h2>
      <p class="px-5 pb-4 text-sm text-text-secondary">Only approved hosts can load metadata and artwork. Each site can see your IP address and the requested URL.</p>
      <p v-if="!mediaHosts.length" class="px-5 pb-4 text-sm">No approved hosts.</p>
      <div v-for="entry in mediaHosts" :key="entry.host" class="border-t border-border-color px-5 py-3 flex items-center justify-between gap-3 text-sm">
        <div class="break-all">{{ entry.host }} <span class="text-text-secondary">· {{ entry.persistent ? 'Always' : 'Until quit' }}</span></div>
        <button type="button" class="rounded-button border border-border-color px-3 py-2" @click="revokeMedia(entry.host)">Revoke</button>
      </div>
    </section>

    <section class="rounded-card border border-[var(--color-brand-danger)]/30 overflow-hidden">
      <h2 class="px-5 pt-4 pb-3 text-xs font-medium uppercase tracking-wide text-[var(--color-brand-danger)]">Danger Zone</h2>
      <button
        @click="handleSettingClick('Clear All Data')"
        type="button"
        class="w-full text-left border-t border-[var(--color-brand-danger)]/20 px-5 py-4 flex items-center justify-between gap-4 hover:bg-[var(--color-brand-danger-soft)] transition-colors"
      >
        <div class="min-w-0">
          <div class="text-text-primary font-medium text-sm">Clear All Data</div>
          <div class="text-text-secondary text-xs text-pretty">Delete all wallets, settings, and passwords. Cannot be undone.</div>
        </div>
        <span class="text-[var(--color-brand-danger)] text-xs font-medium shrink-0">Clear</span>
      </button>
    </section>

    <p class="text-text-secondary text-xs tabular-nums">
      Version {{ appVersion }}
    </p>

    <!-- Clear Data Confirmation Modal -->
    <div v-if="showClearDataModal" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-[var(--qrl-dark)] dark:text-text-primary">Clear All Data</h2>
          <button
            @click="closeClearDataModal"
            :disabled="clearDataBusy"
            class="p-2 text-[var(--qrl-dark)] dark:text-text-secondary hover:text-[var(--qrl-dark)]/80 dark:hover:text-text-primary transition-colors"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <div class="mb-4">
          <p class="text-[var(--qrl-dark)] dark:text-text-secondary mb-2">This action will permanently delete:</p>
          <ul class="list-disc list-inside text-[var(--qrl-dark)] dark:text-text-secondary mb-4">
            <li>All wallets and their balances</li>
            <li>Transaction history</li>
            <li>Settings and preferences</li>
            <li>Saved passwords</li>
          </ul>
          <p class="text-[var(--qrl-dark)] dark:text-text-secondary mb-4">Please enter the following code to confirm:</p>
          <div class="text-2xl font-bold text-center mb-4 bg-gray-100 dark:bg-gray-800 p-4 rounded-button font-mono tracking-wider text-gray-900 dark:text-white">
            {{ generatedCode }}
          </div>
          <input
            ref="confirmationInput"
            v-model="confirmationCode"
            type="text"
            placeholder="Enter 6-digit code"
            class="w-full px-4 py-2 rounded-button border border-border-color bg-input-bg text-gray-900 dark:text-text-primary focus:outline-none focus:border-[var(--qrl-dark)] dark:focus:border-[var(--qrl-dark)]"
            maxlength="6"
            @keydown.enter="handleEnterKey"
          />
          <div v-if="passwordStore.hasPassword" class="mt-4">
            <label for="passwordConfirmation" class="block text-sm font-medium text-text-primary mb-1">Enter your password to confirm</label>
            <input
              id="passwordConfirmation"
              v-model="passwordConfirmation"
              type="password"
              class="w-full px-4 py-2 rounded-button border border-border-color bg-input-bg text-[var(--qrl-dark)] dark:text-text-secondary focus:outline-none focus:border-[var(--qrl-dark)] dark:focus:border-[var(--qrl-dark)]"
              placeholder="Enter your password"
            />
          </div>
        </div>
        <p v-if="clearDataError" class="mb-4 text-sm text-red-600 dark:text-red-400">{{ clearDataError }}</p>
        <div class="flex justify-end gap-4">
          <button 
            @click="closeClearDataModal"
            :disabled="clearDataBusy"
            class="px-4 py-2 rounded-button border border-border-color bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-[var(--qrl-dark)] dark:text-white"
          >
            Cancel
          </button>
          <button
            @click="handleClearData" 
            class="px-4 py-2 rounded-button bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="!canClearData || clearDataBusy"
          >
            {{ clearDataBusy ? 'Erasing…' : 'Clear All Data' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Password Management Modal -->
    <div v-if="showPasswordModal" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-[var(--qrl-dark)] dark:text-text-primary">Manage Password</h2>
          <button
            @click="showPasswordModal = false"
            class="p-2 text-[var(--qrl-dark)] dark:text-text-secondary hover:text-[var(--qrl-dark)]/80 dark:hover:text-text-primary transition-colors"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        
        <div class="space-y-4">
          <div v-if="!passwordStore.hasPassword">
            <label for="newPassword" class="block text-sm font-medium text-text-primary mb-1">New Password</label>
            <input
              id="newPassword"
              v-model="newPassword"
              type="password"
              class="w-full px-4 py-2 rounded-button border border-border-color bg-input-bg text-[var(--qrl-dark)] dark:text-text-secondary focus:outline-none focus:ring-2 focus:ring-[var(--qrl-dark)]"
              placeholder="Enter new password"
              @keydown.enter="isValidPassword && handlePasswordChange()"
            />
            <div class="mt-1 text-sm">
              <p :class="newPassword.length >= 8 ? 'text-green-500' : 'text-red-500'">
                • Password must be at least 8 characters
              </p>
              <p :class="newPassword === confirmPassword && newPassword.length > 0 ? 'text-green-500' : 'text-red-500'">
                • Passwords must match
              </p>
            </div>
          </div>
          <div v-else>
            <label for="currentPassword" class="block text-sm font-medium text-text-primary mb-1">Current Password</label>
            <input
              id="currentPassword"
              v-model="currentPassword"
              type="password"
              class="w-full px-4 py-2 rounded-button border border-border-color bg-input-bg text-[var(--qrl-dark)] dark:text-text-secondary focus:outline-none focus:ring-2 focus:ring-[var(--qrl-dark)]"
              placeholder="Enter current password"
              @keydown.enter="isValidPassword && handlePasswordChange()"
            />
            <label for="newPassword" class="block text-sm font-medium text-text-primary mb-1 mt-4">New Password</label>
            <input
              id="newPassword"
              v-model="newPassword"
              type="password"
              class="w-full px-4 py-2 rounded-button border border-border-color bg-input-bg text-[var(--qrl-dark)] dark:text-text-secondary focus:outline-none focus:ring-2 focus:ring-[var(--qrl-dark)]"
              placeholder="Enter new password"
              @keydown.enter="isValidPassword && handlePasswordChange()"
            />
            <div class="mt-1 text-sm">
              <p :class="newPassword.length >= 8 ? 'text-green-500' : 'text-red-500'">
                • Password must be at least 8 characters
              </p>
              <p :class="newPassword === confirmPassword && newPassword.length > 0 ? 'text-green-500' : 'text-red-500'">
                • Passwords must match
              </p>
            </div>
          </div>
          
          <div>
            <label for="confirmPassword" class="block text-sm font-medium text-text-primary mb-1">Confirm Password</label>
            <input
              id="confirmPassword"
              v-model="confirmPassword"
              type="password"
              class="w-full px-4 py-2 rounded-button border border-border-color bg-input-bg text-[var(--qrl-dark)] dark:text-text-secondary focus:outline-none focus:ring-2 focus:ring-[var(--qrl-dark)]"
              placeholder="Confirm password"
              @keydown.enter="isValidPassword && handlePasswordChange()"
            />
          </div>
        </div>

        <p v-if="passwordChangeError" class="mb-4 text-sm text-red-600 dark:text-red-400">{{ passwordChangeError }}</p>
        <div class="flex justify-end gap-4 mt-6">
          <button
            @click="showPasswordModal = false"
            class="px-4 py-2 rounded-button border border-border-color bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-[var(--qrl-dark)] dark:text-white"
          >
            Cancel
          </button>
          <button
            @click="handlePasswordChange"
            class="px-4 py-2 rounded-button bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] hover:bg-[var(--button-hover-bg)] disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="!isValidPassword"
          >
            {{ passwordStore.hasPassword ? 'Change Password' : 'Set Password' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Enable Touch ID Modal -->
    <div v-if="showBiometricModal" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-text-primary">Enable Touch ID</h2>
          <button
            type="button"
            @click="showBiometricModal = false"
            class="p-2 text-text-secondary hover:text-text-primary"
            aria-label="Close"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <p class="text-text-secondary text-sm mb-4">
          Enter your current password. It will be stored in the macOS keychain and
          released only after a successful Touch ID prompt.
        </p>
        <label for="biometricPassword" class="block text-sm font-medium text-text-primary mb-1">
          Current Password
        </label>
        <input
          id="biometricPassword"
          name="biometricPassword"
          v-model="biometricPassword"
          type="password"
          class="w-full px-4 py-2 rounded-button border border-input-border bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
          @keydown.enter="confirmEnableBiometric"
        />
        <div v-if="biometricError" class="mt-2 p-2 rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm">
          {{ biometricError }}
        </div>
        <div class="mt-6 flex justify-end gap-3">
          <button
            type="button"
            @click="showBiometricModal = false"
            class="px-4 py-2 rounded-button border border-border-color bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="confirmEnableBiometric"
            :disabled="biometricBusy || !biometricPassword"
            class="px-4 py-2 rounded-button bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] disabled:opacity-50 flex items-center gap-2"
          >
            <Fingerprint class="w-4 h-4" />
            Enable
          </button>
        </div>
      </div>
    </div>

    <!-- Clear Password Confirmation Modal -->
    <div v-if="showClearPasswordModal" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-[var(--qrl-dark)] dark:text-text-primary">Clear Password</h2>
          <button
            @click="showClearPasswordModal = false"
            class="p-2 text-[var(--qrl-dark)] dark:text-text-secondary hover:text-[var(--qrl-dark)]/80 dark:hover:text-text-primary transition-colors"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <div class="mb-4">
          <p class="text-[var(--qrl-dark)] dark:text-text-secondary mb-4">
            This removes the screen lock. Anyone using this computer will be able to see your address book and history. Your funds are not affected: this app never stores signing keys.
          </p>
          <div v-if="clearPasswordError" class="mb-4 p-4 bg-red-100 dark:bg-red-900/30 rounded-button">
            <p class="text-red-600 dark:text-red-400">
              {{ clearPasswordError }}
            </p>
          </div>
          <div class="space-y-4">
            <div>
              <label for="clearPassword" class="block text-sm font-medium text-text-primary mb-1">Enter Current Password</label>
              <input
                id="clearPassword"
                v-model="clearPassword"
                type="password"
                class="w-full px-4 py-2 rounded-button border border-border-color bg-input-bg text-gray-900 dark:text-text-primary focus:outline-none focus:border-[var(--qrl-dark)] dark:focus:border-[var(--qrl-dark)]"
                placeholder="Enter your current password"
              />
            </div>
            <div class="flex items-start space-x-3">
              <input
                type="checkbox"
                id="confirmClear"
                v-model="confirmClear"
                class="mt-1 w-4 h-4 text-[var(--qrl-dark)] border-border-color rounded focus:ring-[var(--qrl-dark)]"
              />
              <label 
                for="confirmClear" 
                class="text-[var(--qrl-dark)] dark:text-text-secondary"
              >
                I understand that removing password protection will make my wallet less secure
              </label>
            </div>
          </div>
        </div>
        <div class="flex justify-end gap-4">
          <button 
            @click="showClearPasswordModal = false" 
            class="px-4 py-2 rounded-button border border-border-color bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-[var(--qrl-dark)] dark:text-white"
          >
            Cancel
          </button>
          <button
            @click="handleClearPassword" 
            class="px-4 py-2 rounded-button bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="!canClearPassword"
          >
            Clear Password
          </button>
        </div>
      </div>
    </div>

    <!-- Create Backup Modal -->
    <div v-if="showBackupModal" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-text-primary">Create Backup</h2>
          <button
            type="button"
            @click="closeBackupModal"
            class="p-2 text-text-secondary hover:text-text-primary transition-colors"
            aria-label="Close"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <p class="text-text-secondary text-sm mb-4 text-pretty">
          Encrypts your address book, settings, password hash, and transaction
          history. Pick a strong password — without it the backup can't be
          restored.
        </p>
        <div class="space-y-3">
          <div>
            <label for="backupPassword" class="block text-sm font-medium text-text-primary mb-1">
              Backup Password
            </label>
            <input
              id="backupPassword"
              name="backupPassword"
              v-model="backupPassword"
              type="password"
              autocomplete="new-password"
              class="w-full px-4 py-2 rounded-button border border-input-border bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
              placeholder="At least 8 characters"
              @keydown.enter="isBackupPasswordValid && createBackup()"
            />
          </div>
          <div>
            <label for="backupPasswordConfirm" class="block text-sm font-medium text-text-primary mb-1">
              Confirm Password
            </label>
            <input
              id="backupPasswordConfirm"
              name="backupPasswordConfirm"
              v-model="backupPasswordConfirm"
              type="password"
              autocomplete="new-password"
              class="w-full px-4 py-2 rounded-button border border-input-border bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
              placeholder="Re-enter password"
              @keydown.enter="isBackupPasswordValid && createBackup()"
            />
            <div class="mt-1 text-xs space-y-0.5">
              <p :class="backupPassword.length >= 8 ? 'text-[var(--color-brand-success)]' : 'text-text-secondary'">
                • At least 8 characters
              </p>
              <p :class="backupPassword.length > 0 && backupPassword === backupPasswordConfirm ? 'text-[var(--color-brand-success)]' : 'text-text-secondary'">
                • Passwords match
              </p>
            </div>
          </div>
        </div>
        <div v-if="backupError" class="mt-3 p-2 rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm">
          {{ backupError }}
        </div>
        <div class="mt-6 flex justify-end gap-3">
          <button
            type="button"
            @click="closeBackupModal"
            class="px-4 py-2 rounded-button border border-border-color bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="createBackup"
            :disabled="!isBackupPasswordValid || backupBusy"
            class="px-4 py-2 rounded-button bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] disabled:opacity-50 font-medium flex items-center gap-2"
          >
            <Loader v-if="backupBusy" class="w-4 h-4 animate-spin" />
            {{ backupBusy ? 'Encrypting…' : 'Create & Download' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Restore Backup Modal -->
    <div v-if="showRestoreModal" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-card p-6 border border-border-color max-w-md w-full shadow-card">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-semibold text-text-primary">Restore Backup</h2>
          <button
            type="button"
            @click="closeRestoreModal"
            class="p-2 text-text-secondary hover:text-text-primary transition-colors"
            aria-label="Close"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <div class="rounded-button border border-[var(--color-brand-danger)]/40 bg-[var(--color-brand-danger-soft)] p-3 mb-4 flex items-start gap-2">
          <AlertCircle class="w-4 h-4 mt-0.5 text-[var(--color-brand-danger)] shrink-0" />
          <p class="text-xs text-[var(--color-brand-danger-hover)] text-pretty">
            Restoring replaces your current address book, settings and transaction
            history. The app password on this computer is kept. The current state
            can't be recovered unless you backed it up first.
          </p>
        </div>

        <div class="space-y-3">
          <div>
            <label class="block text-sm font-medium text-text-primary mb-1">Backup file</label>
            <div
              class="border-2 border-dashed rounded-button p-4 text-center cursor-pointer transition-colors"
              :class="[
                restoreFileLoaded
                  ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/5'
                  : 'border-border-color hover:border-[var(--accent-color)]',
              ]"
              @dragover.prevent
              @drop.prevent="handleRestoreFileDrop"
              @click="triggerRestoreFileInput"
            >
              <input
                ref="restoreFileInput"
                type="file"
                name="restoreFile"
                class="hidden"
                accept=".json,application/json"
                :disabled="restoreBusy"
                @change="handleRestoreFileSelect"
              />
              <p v-if="!restoreFileLoaded" class="text-sm text-text-primary">
                Drop a backup .json file or click to browse
              </p>
              <p v-else class="text-sm text-text-primary truncate">
                Loaded: {{ restoreFileName }}
              </p>
            </div>
          </div>

          <div>
            <label for="restorePassword" class="block text-sm font-medium text-text-primary mb-1">
              Backup Password
            </label>
            <input
              id="restorePassword"
              name="restorePassword"
              v-model="restorePassword"
              :disabled="restoreBusy"
              type="password"
              autocomplete="current-password"
              class="w-full px-4 py-2 rounded-button border border-input-border bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
              placeholder="Enter the password used when this backup was created"
              @keydown.enter="canRestore && restoreBackup()"
            />
          </div>

          <div v-if="passwordStore.hasPassword">
            <label for="restoreAppPassword" class="block text-sm font-medium text-text-primary mb-1">
              Current App Password
            </label>
            <input
              id="restoreAppPassword"
              name="restoreAppPassword"
              v-model="restoreAppPassword"
              :disabled="restoreBusy"
              type="password"
              autocomplete="off"
              class="w-full px-4 py-2 rounded-button border border-input-border bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
              placeholder="Required to replace the data on this computer"
            />
          </div>

          <div v-if="restorePreview" class="rounded-button border border-border-color p-3 text-xs text-text-secondary">
            <p class="font-medium text-text-primary mb-1">This backup contains</p>
            <p>{{ restorePreview.wallets }} address book entries · {{ restorePreview.transactions }} history entries</p>
            <p class="break-all">RPC endpoint: {{ restorePreview.endpoint || 'none' }}</p>
            <p class="mt-1">Check the endpoint and, after restoring, the addresses: a backup from someone else can replace both.</p>
          </div>

          <label class="flex items-start gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              v-model="restoreAcknowledged"
              class="mt-0.5 h-4 w-4 accent-[var(--color-brand-primary)]"
            />
            <span class="text-xs text-text-secondary text-pretty">
              I understand this will replace my existing address book, settings and
              transaction history. The app password on this computer is kept.
            </span>
          </label>
        </div>

        <div v-if="restoreError" class="mt-3 p-2 rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm">
          {{ restoreError }}
        </div>

        <div class="mt-6 flex justify-end gap-3">
          <button
            type="button"
            @click="closeRestoreModal"
            class="px-4 py-2 rounded-button border border-border-color bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="restoreBackup"
            :disabled="!canRestore || restoreBusy"
            class="px-4 py-2 rounded-button bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 font-medium flex items-center gap-2"
          >
            <Loader v-if="restoreBusy" class="w-4 h-4 animate-spin" />
            {{ restoreBusy ? 'Restoring…' : restorePreview ? 'Replace my data' : 'Check backup' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { TESTNET, validateCustomNetwork, validateRpcChainId } from '@/helpers/network-config'
import { ref, onMounted, watch, onUnmounted, computed, type Component } from 'vue'
import { Key, Network, Lock, Download, ChevronDown, X, Bug, Fingerprint, Loader, CheckCircle2, AlertCircle } from '@lucide/vue'
import { useThemeStore } from '@/stores/theme'
import type { MediaHost } from 'shared/bridge'
import { useSettingsStore, type DefaultSigner } from '@/stores/settings'
import Identicon from '@/components/Identicon.vue'
import { addressHexBody } from '@/helpers/identicon'
import { IDENTICON_STYLES, IDENTICON_STYLE_LABELS, type IdenticonStyle } from '@/helpers/identiconStyles'
import type { AddressBookGrouping, AddressBookSort } from '@/helpers/addressBook'
import { usePasswordStore } from '@/stores/password'
import { useNetworkStore } from '@/stores/network'
import { useRouter, useRoute } from 'vue-router'
import {
  encryptBackup,
  decryptBackup,
  applyBackup,
  describeBackup,
  MAX_BACKUP_FILE_BYTES,
  type BackupPayload,
  snapshotLocalStorage,
  downloadBackup,
  suggestedBackupName,
  type EncryptedBackupFile,
} from '@/helpers/backupFile'
import { useToastStore } from '@/stores/toast'
import { useWalletStore } from '@/stores/wallet'

interface SettingSection {
  icon: Component
  title: string
  description: string
  action: string
}

const settings: SettingSection[] = [
  {
    icon: Key,
    title: 'Backup',
    description: 'Export your address book and settings',
    action: 'Manage',
  },
  {
    icon: Network,
    title: 'Network Settings',
    description: 'Configure node connection',
    action: 'Configure',
  },
  {
    icon: Lock,
    title: 'Security',
    description: 'Set password and encryption',
    action: 'Manage',
  },
  {
    icon: Download,
    title: 'Updates',
    description: 'Check for wallet updates',
    action: 'Check',
  },
]

// Add Debug settings to the end if in development mode
if (import.meta.env.DEV) {
  settings.push({
    icon: Bug,
    title: 'Debug Settings',
    description: 'Development tools and options',
    action: 'Configure',
  })
}

const selectedSetting = ref<string | null>(null)
const isSecurityExpanded = ref(false)
const isNetworkExpanded = ref(false)
const isDebugExpanded = ref(false)
const isBackupExpanded = ref(false)
const themeStore = useThemeStore()
const settingsStore = useSettingsStore()
const passwordStore = usePasswordStore()
const networkStore = useNetworkStore()
const selectedTheme = ref<'light' | 'dark' | 'system'>(themeStore.theme)

const addressBookGrouping = computed<AddressBookGrouping>({
  get: () => settingsStore.addressBookGrouping,
  set: value => settingsStore.setAddressBookGrouping(value),
})
const addressBookSort = computed<AddressBookSort>({
  get: () => settingsStore.addressBookSort,
  set: value => settingsStore.setAddressBookSort(value),
})
const defaultSigner = computed<DefaultSigner>({
  get: () => settingsStore.defaultSigner,
  set: value => saveSetting(() => settingsStore.setDefaultSigner(value)),
})

const appVersion = ref('0.0.0')
const showClearDataModal = ref(false)
const confirmationCode = ref('')
const generatedCode = ref('')
const confirmationInput = ref<HTMLInputElement | null>(null)
const showPasswordModal = ref(false)
const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const passwordConfirmation = ref('')
const showClearPasswordModal = ref(false)
const clearPassword = ref('')
const confirmClear = ref(false)

type EndpointTestStatus = 'idle' | 'testing' | 'success' | 'failure'
const draftEndpoint = ref(networkStore.customEndpoint)
const draftChainId = ref(networkStore.customChainId)
const endpointTestStatus = ref<EndpointTestStatus>('idle')
const endpointTestMessage = ref('')
const endpointDirty = computed(() => draftEndpoint.value !== networkStore.customEndpoint || draftChainId.value !== networkStore.customChainId)
const networkDraftError = computed(() => {
  try { validateCustomNetwork(draftEndpoint.value, draftChainId.value); return '' }
  catch (e) { return e instanceof Error ? e.message : 'Enter a Chain ID and RPC endpoint.' }
})
const networkDraftValid = computed(() => !networkDraftError.value)
let endpointTestGeneration = 0
watch([draftEndpoint, draftChainId], () => {
  endpointTestGeneration++
  endpointTestStatus.value = 'idle'; endpointTestMessage.value = ''
}, {flush:'sync'})
watch(() => [networkStore.customEndpoint, networkStore.customChainId], ([endpoint, chainId]) => {
  draftEndpoint.value = endpoint; draftChainId.value = chainId
})
const onDraftEndpointInput = (e: Event) => { draftEndpoint.value = (e.target as HTMLInputElement).value }
const testEndpoint = async () => {
  if (!networkDraftValid.value) return
  const generation = ++endpointTestGeneration
  const config = validateCustomNetwork(draftEndpoint.value, draftChainId.value)
  endpointTestStatus.value = 'testing'; endpointTestMessage.value = ''
  try {
    if (!window.zond) throw Error('Not available outside the desktop application')
    const reported = await window.zond.rpcTest(config.endpoint)
    if (generation !== endpointTestGeneration) return
    const actual = validateRpcChainId(reported, config.chainId)
    endpointTestStatus.value = 'success'
    endpointTestMessage.value = `Connected · Chain ID ${actual} matches`
  } catch (err) {
    if (generation !== endpointTestGeneration) return
    endpointTestStatus.value = 'failure'
    endpointTestMessage.value = err instanceof Error ? err.message : 'Connection failed'
  }
}
const selectNetwork = (type: 'testnet' | 'custom') => {
  try { networkStore.setNetworkType(type) }
  catch (err) { toastStore.showToast(err instanceof Error ? err.message : 'Could not change network', 'error') }
}
const saveEndpoint = () => {
  if (!endpointDirty.value || !networkDraftValid.value) return
  try {
    networkStore.setCustomNetwork(draftEndpoint.value, draftChainId.value)
    draftEndpoint.value = networkStore.customEndpoint; draftChainId.value = networkStore.customChainId
    toastStore.showToast('Custom network saved', 'success')
  } catch (err) {
    endpointTestStatus.value = 'failure'
    endpointTestMessage.value = err instanceof Error ? err.message : 'Could not save network'
  }
}

const toastStore = useToastStore()
// If the choice could not be saved, put the native radio back on the stored one.
const chooseIdenticonStyle = (option: IdenticonStyle, event: Event) => {
  saveSetting(() => settingsStore.setIdenticonStyle(option))
  if (settingsStore.identiconStyle !== option) {
    const group = (event.target as HTMLInputElement).form ?? document
    const stored = group.querySelector<HTMLInputElement>(`input[name="identicon-style"][value="${settingsStore.identiconStyle}"]`)
    if (stored) stored.checked = true
  }
}
// A setting that cannot be saved is not applied; say so instead of failing silently.
const saveSetting = (apply: () => void) => {
  try { apply() } catch (err) {
    console.error('Saving settings failed:', err)
    toastStore.showToast('Could not save this setting. It was not changed.', 'error')
  }
}
// Previews use the first address in the address book, or a fixed sample.
const SAMPLE_ICON_HEX = '458f5562d6507318e05b05379789238adb1b896a4b07c53fc5200a42b8685196270524fbdc8455dc60c44ac97c8a17f263ac3a07a13f8383294d92ce68d6e3b8'
const identiconPreviewHex = computed(() => addressHexBody(useWalletStore().wallets[0]?.address) ?? SAMPLE_ICON_HEX)

const showBackupModal = ref(false)
const backupPassword = ref('')
const backupPasswordConfirm = ref('')
const backupBusy = ref(false)
const backupError = ref('')

const isBackupPasswordValid = computed(
  () =>
    backupPassword.value.length >= 8 &&
    backupPassword.value === backupPasswordConfirm.value
)

const openBackupModal = () => {
  backupPassword.value = ''
  backupPasswordConfirm.value = ''
  backupError.value = ''
  backupBusy.value = false
  showBackupModal.value = true
}

const closeBackupModal = () => {
  if (backupBusy.value) return
  showBackupModal.value = false
  backupPassword.value = ''
  backupPasswordConfirm.value = ''
  backupError.value = ''
}

const createBackup = async () => {
  if (!isBackupPasswordValid.value || backupBusy.value) return
  backupError.value = ''
  backupBusy.value = true
  try {
    // Yield to the event loop so the spinner paints before scrypt blocks.
    await new Promise(resolve => setTimeout(resolve, 0))
    const file = encryptBackup(
      {
        exportedAt: new Date().toISOString(),
        appVersion: appVersion.value,
        data: snapshotLocalStorage(),
      },
      backupPassword.value
    )
    downloadBackup(file, suggestedBackupName())
    toastStore.showToast('Backup downloaded', 'success')
    closeBackupModal()
  } catch (err) {
    backupError.value = err instanceof Error ? err.message : 'Backup failed'
  } finally {
    backupBusy.value = false
  }
}

const showRestoreModal = ref(false)
const restorePassword = ref('')
const restoreBusy = ref(false)
const restoreError = ref('')
const restoreAcknowledged = ref(false)
const restoreFileLoaded = ref(false)
const restoreFileName = ref('')
const restoreFileContent = ref<EncryptedBackupFile | null>(null)
const restoreFileInput = ref<HTMLInputElement | null>(null)
const restoreAppPassword = ref('')
// Set once the file has been decrypted and validated; nothing is replaced
// until the user has seen this and confirmed a second time.
const restorePayload = ref<BackupPayload | null>(null)
const restorePreview = computed(() => (restorePayload.value ? describeBackup(restorePayload.value.data) : null))

// The preview belongs to the password it was decrypted with. Editing the
// password returns the dialog to the check step.
watch(restorePassword, () => { if (!restoreBusy.value) restorePayload.value = null })

const canRestore = computed(
  () =>
    restoreFileLoaded.value &&
    !restoreReading.value &&
    restorePassword.value.length > 0 &&
    (!passwordStore.hasPassword || restoreAppPassword.value.length > 0) &&
    restoreAcknowledged.value
)

const openRestoreModal = () => {
  restorePassword.value = ''
  restoreError.value = ''
  restoreBusy.value = false
  restoreAcknowledged.value = false
  restoreFileLoaded.value = false
  restoreFileName.value = ''
  restoreFileContent.value = null
  restoreAppPassword.value = ''
  restorePayload.value = null
  restoreSession++
  restoreReading.value = false
  if (restoreFileInput.value) restoreFileInput.value.value = ''
  showRestoreModal.value = true
}

const closeRestoreModal = () => {
  if (restoreBusy.value) return
  showRestoreModal.value = false
  restorePassword.value = ''
  restoreError.value = ''
  restoreAcknowledged.value = false
  restoreFileLoaded.value = false
  restoreFileName.value = ''
  restoreFileContent.value = null
  restoreAppPassword.value = ''
  restorePayload.value = null
  restoreSession++
  restoreReading.value = false
  if (restoreFileInput.value) restoreFileInput.value.value = ''
}

const triggerRestoreFileInput = () => restoreFileInput.value?.click()

const handleRestoreFileDrop = (e: DragEvent) => {
  const file = e.dataTransfer?.files[0]
  if (file) readRestoreFile(file)
}

const handleRestoreFileSelect = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (file) readRestoreFile(file)
}

// Each read (and each opening or closing of the dialog) starts a new session.
// A read that finishes after it has been superseded commits nothing.
let restoreSession = 0
const restoreReading = ref(false)

const readRestoreFile = async (file: File) => {
  if (restoreBusy.value) return
  const session = ++restoreSession
  restoreError.value = ''
  // The previous file is dropped at once, so nothing can be previewed or
  // applied from it while its replacement is being read.
  restorePayload.value = null
  restoreFileLoaded.value = false
  restoreFileContent.value = null
  restoreFileName.value = ''
  restoreReading.value = true
  try {
    if (file.size > MAX_BACKUP_FILE_BYTES) throw new Error('Backup file is too large')
    const text = await file.text()
    const parsed = JSON.parse(text)
    if (parsed?.type !== 'zond-wallet-backup' || parsed?.Crypto?.kdf !== 'scrypt') {
      throw new Error('Not a Zond Gateway backup file')
    }
    if (session !== restoreSession) return
    restorePayload.value = null
    restoreFileContent.value = parsed as EncryptedBackupFile
    restoreFileName.value = file.name
    restoreFileLoaded.value = true
  } catch (err) {
    if (session !== restoreSession) return
    restoreFileLoaded.value = false
    restoreFileContent.value = null
    restoreFileName.value = ''
    restoreError.value =
      err instanceof Error ? err.message : 'Could not read backup file'
  } finally {
    if (session === restoreSession) restoreReading.value = false
  }
}

const restoreBackup = async () => {
  if (!canRestore.value || !restoreFileContent.value || restoreBusy.value) return
  restoreError.value = ''
  restoreBusy.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 0))
    if (passwordStore.hasPassword && !passwordStore.validatePassword(restoreAppPassword.value)) {
      throw new Error('Current app password is incorrect')
    }
    if (!restorePayload.value) {
      // First step: decrypt and validate, then show what the file contains.
      restorePayload.value = decryptBackup(restoreFileContent.value, restorePassword.value)
      restoreBusy.value = false
      return
    }
    // What was previewed is what gets applied: taken before the await below,
    // during which the file and password controls are locked (restoreBusy).
    const confirmed = restorePayload.value
    // The stored Touch ID credential belongs to the data being replaced. It
    // goes first: if it cannot be removed, nothing is replaced.
    if (!(await removeBiometricCredential())) {
      throw new Error(`Nothing was replaced: the Touch ID credential could not be removed (${biometricRemovalError.value}). Try again.`)
    }
    applyBackup(confirmed)
    // A hard reload re-initialises every store from the freshly restored
    // localStorage, which is simpler than poking each store individually.
    window.location.reload()
  } catch (err) {
    restoreError.value = err instanceof Error ? err.message : 'Restore failed'
    restoreBusy.value = false
  }
}

const biometricSupported = ref(false)
const biometricBusy = ref(false)
const showBiometricModal = ref(false)
const biometricPassword = ref('')
const biometricError = ref('')

// Why the stored Touch ID credential could not be removed, while it is still
// there. Shown at the top of the page with a retry button.
const biometricRemovalError = ref('')

// Removes the Touch ID credential. False, with the reason recorded, if the
// main process reports a failure or cannot be reached.
const removeBiometricCredential = async (): Promise<boolean> => {
  try {
    const result = await window.zond?.biometric.clear()
    if (result && !result.success) throw new Error(result.error || 'unknown error')
    biometricRemovalError.value = ''
    return true
  } catch (err) {
    biometricRemovalError.value = err instanceof Error ? err.message : 'unknown error'
    return false
  }
}

const retryBiometricRemoval = async () => {
  if (biometricBusy.value) return
  biometricBusy.value = true
  try {
    if (await removeBiometricCredential()) {
      settingsStore.setBiometricEnabled(false)
      toastStore.showToast('Touch ID credential removed', 'success')
    }
    await refreshBiometricSupport()
  } finally {
    biometricBusy.value = false
  }
}

const refreshBiometricSupport = async () => {
  try {
    const probe = await window.zond?.biometric.status()
    biometricSupported.value = Boolean(probe?.supported)
    if (!probe?.hasCredential && settingsStore.biometricEnabled) {
      settingsStore.setBiometricEnabled(false)
    }
    // A credential with Touch ID unlock off is a leftover from a removal that
    // failed, possibly before a reload.
    if (probe?.hasCredential && !settingsStore.biometricEnabled && !biometricRemovalError.value) {
      biometricRemovalError.value = 'an earlier removal did not complete'
    }
  } catch {
    biometricSupported.value = false
  }
}

const toggleBiometric = async () => {
  biometricError.value = ''
  if (settingsStore.biometricEnabled) {
    biometricBusy.value = true
    try {
      // Stays enabled if the credential is still there; the notice at the top
      // of the page explains and offers a retry.
      if (await removeBiometricCredential()) settingsStore.setBiometricEnabled(false)
      await refreshBiometricSupport()
    } finally {
      biometricBusy.value = false
    }
    return
  }
  biometricPassword.value = ''
  showBiometricModal.value = true
}

const confirmEnableBiometric = async () => {
  biometricError.value = ''
  if (!passwordStore.validatePassword(biometricPassword.value)) {
    biometricError.value = 'Password incorrect'
    return
  }
  biometricBusy.value = true
  try {
    const result = await window.zond?.biometric.enable(biometricPassword.value)
    if (result?.success) {
      settingsStore.setBiometricEnabled(true)
      showBiometricModal.value = false
      biometricPassword.value = ''
      await refreshBiometricSupport()
    } else {
      biometricError.value = (result && !result.success && result.error) || 'Failed to enable Touch ID'
    }
  } finally {
    biometricBusy.value = false
  }
}

const router = useRouter()
const route = useRoute()

const isValidPassword = computed(() => {
  
  if (!passwordStore.hasPassword) {
    const isValid = newPassword.value.length >= 8 && newPassword.value === confirmPassword.value
    return isValid
  }
  const isValid = currentPassword.value && newPassword.value.length >= 8 && newPassword.value === confirmPassword.value
  return isValid
})

const canClearData = computed(() => {
  if (confirmationCode.value !== generatedCode.value) return false
  // The password itself is checked once, on submit (it is a slow hash).
  return !passwordStore.hasPassword || passwordConfirmation.value.length > 0
})
const clearDataError = ref('')
const clearPasswordError = ref('')

const canClearPassword = computed(() => clearPassword.value.length > 0 && confirmClear.value)

// Generate a random 6-digit code
const generateConfirmationCode = () => {
  generatedCode.value = (100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000)).toString()
}

const mediaHosts = ref<MediaHost[]>([])
async function revokeMedia(host: string) {
  try { mediaHosts.value = await window.zond?.revokeNftHost(host) ?? [] }
  catch { toastStore.showToast('Could not revoke media permission.', 'error') }
}

onMounted(() => {
  window.zond?.nftHosts().then(hosts => { mediaHosts.value = hosts })
  // Initialize theme from store
  selectedTheme.value = themeStore.theme
  // Load settings
  settingsStore.loadSettings()
  fetchAppVersion()
  refreshBiometricSupport()
  // Add keyboard event listener
  window.addEventListener('keydown', handleKeydown)

  // Check for setPassword query parameter
  const urlParams = new URLSearchParams(window.location.search)
  
  if (urlParams.get('setPassword') === 'true') {
    isSecurityExpanded.value = true
    selectedSetting.value = 'Security'
    // Show password modal after a short delay
    setTimeout(() => {
      showPasswordModal.value = true
    }, 100)
  }
})

// Watch for theme changes from other components
watch(() => themeStore.theme, (newTheme) => {
  selectedTheme.value = newTheme
})

// Watch for route changes
watch(() => route.query, (query) => {
  if (query.setPassword === 'true') {
    isSecurityExpanded.value = true
    selectedSetting.value = 'Security'
    showPasswordModal.value = true
  }
  if (query.openSection === 'network') {
    isNetworkExpanded.value = true
    selectedSetting.value = 'Network Settings'
  } else if (query.openSection === 'security') {
    isSecurityExpanded.value = true
    selectedSetting.value = 'Security'
  } else if (query.openSection === 'debug') {
    isDebugExpanded.value = true
    selectedSetting.value = 'Debug Settings'
  }
}, { immediate: true })

const handleSettingClick = (title: string) => {
  if (title === 'Security') {
    isSecurityExpanded.value = !isSecurityExpanded.value
    selectedSetting.value = isSecurityExpanded.value ? 'Security' : null
  } else if (title === 'Network Settings') {
    isNetworkExpanded.value = !isNetworkExpanded.value
    selectedSetting.value = isNetworkExpanded.value ? 'Network Settings' : null
  } else if (title === 'Debug Settings') {
    isDebugExpanded.value = !isDebugExpanded.value
    selectedSetting.value = isDebugExpanded.value ? 'Debug Settings' : null
  } else if (title === 'Backup') {
    isBackupExpanded.value = !isBackupExpanded.value
    selectedSetting.value = isBackupExpanded.value ? 'Backup' : null
  } else if (title === 'Clear All Data') {
    // Only opens the confirmation. Nothing is erased until handleClearData
    // has checked the code and the password.
    confirmationCode.value = ''
    passwordConfirmation.value = ''
    clearDataError.value = ''
    generateConfirmationCode()
    showClearDataModal.value = true
    // Use setTimeout to ensure the modal is rendered before focusing
    setTimeout(() => {
      confirmationInput.value?.focus()
    }, 0)
  }
}

// Erases everything this application has stored, then restarts the page so no
// store keeps a copy in memory that could be written back.
// Throws, having erased nothing from local storage, if the main process could
// not remove what it holds (the Touch ID credential and the saved endpoint):
// a half-finished wipe must not look like a finished one.
const wipeAllData = async () => {
  const cleared = await window.zond?.biometric.clear()
  if (cleared && !cleared.success) {
    throw new Error(`Nothing was erased: ${cleared.error || 'the Touch ID credential could not be removed'}. Try again.`)
  }
  try {
    await window.zond?.revokeNftHost(null)
    await window.zond?.setRpcEndpoint('')
  } catch (err) {
    // The credential is already gone; show Touch ID as off rather than as it was.
    await refreshBiometricSupport()
    throw new Error(`The Touch ID credential was removed, but the address book, history and settings remain: network settings or media permissions could not be reset (${err instanceof Error ? err.message : 'unknown error'}). Try again.`, { cause: err })
  }
  localStorage.clear()
  window.location.hash = '#/'
  window.location.reload()
}

const clearDataBusy = ref(false)
const closeClearDataModal = () => {
  if (!clearDataBusy.value) showClearDataModal.value = false
}

const handleClearData = async () => {
  if (!canClearData.value || clearDataBusy.value) return
  clearDataError.value = ''
  if (passwordStore.hasPassword && !passwordStore.validatePassword(passwordConfirmation.value)) {
    clearDataError.value = 'Incorrect password'
    return
  }
  clearDataBusy.value = true
  try {
    // On success the page reloads, so the busy state is only cleared on failure.
    await wipeAllData()
  } catch (err) {
    clearDataError.value = err instanceof Error ? err.message : 'Nothing was erased: cleanup failed. Try again.'
    clearDataBusy.value = false
  }
}

const handleThemeChange = () => {
  themeStore.setTheme(selectedTheme.value)
}

const fetchAppVersion = async () => {
  appVersion.value = (await window.zond?.getAppVersion()) ?? ''
}

// Add keyboard event handler
const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && showPasswordModal.value) {
    showPasswordModal.value = false
  }
}

const handleEnterKey = (e: KeyboardEvent) => {
  e.preventDefault() // Prevent form submission
  handleClearData()
}

const passwordChangeError = ref('')

const handlePasswordChange = async () => {
  passwordChangeError.value = ''
  if (!isValidPassword.value) return

  if (!passwordStore.hasPassword) {
    passwordStore.setPassword(newPassword.value)
    settingsStore.setNoPasswordChoice(false)
  } else {
    if (!passwordStore.validatePassword(currentPassword.value)) {
      passwordChangeError.value = 'Current password is incorrect'
      return
    }
    passwordStore.setPassword(newPassword.value)
    // The stored Touch ID credential holds the old password. Remove it; the
    // user re-enables Touch ID with the new one.
    await retireBiometric()
  }

  currentPassword.value = ''
  newPassword.value = ''
  confirmPassword.value = ''
  showPasswordModal.value = false
  settingsStore.saveSettings()

  // If this was initial setup, redirect back to home
  if (route.query.isInitialSetup === 'true') {
    router.push('/')
  }
}

// Removes the stored Touch ID credential whenever the password it holds stops
// being the current one.
const retireBiometric = async () => {
  const removed = await removeBiometricCredential()
  const wasEnabled = settingsStore.biometricEnabled
  // Off either way: the credential holds a password that is no longer current,
  // so it must not be offered at the lock screen.
  if (wasEnabled) settingsStore.setBiometricEnabled(false)
  if (!removed) {
    toastStore.showToast('The Touch ID credential could not be removed. See the notice at the top of Settings.', 'error')
  } else if (wasEnabled) {
    toastStore.showToast('Touch ID unlock was turned off. Enable it again to use the new password.', 'success')
  }
  await refreshBiometricSupport()
}

const handleClearPassword = async () => {
  clearPasswordError.value = ''
  if (!canClearPassword.value) return
  if (!passwordStore.validatePassword(clearPassword.value)) {
    clearPasswordError.value = 'Incorrect password. Please try again.'
    return
  }

  passwordStore.clearPassword()
  await retireBiometric()
  settingsStore.setNoPasswordChoice(true)
  settingsStore.saveSettings()

  clearPassword.value = ''
  confirmClear.value = false
  showClearPasswordModal.value = false
}

// Clean up event listener
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style>
/* Custom styling for select elements */
select {
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
}
</style> 