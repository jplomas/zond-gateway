<template>
  <div class="max-w-2xl mx-auto space-y-8">
    <h1 class="text-2xl font-semibold tracking-tight text-text-primary">Settings</h1>

    <section class="rounded-card border border-border-color overflow-hidden">
      <h2 class="px-5 pt-4 pb-3 text-xs font-medium uppercase tracking-wide text-text-secondary">Appearance</h2>

      <div class="border-t border-border-color/70 px-5 py-4 flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-text-primary font-medium text-sm">Wallet QR Code</div>
          <div class="text-text-secondary text-xs text-pretty">Show QR code in wallet details</div>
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
                  aria-disabled="true"
                  :checked="networkStore.networkType === 'testnet'"
                  disabled
                  @click.stop
                  class="h-4 w-4 accent-[var(--color-brand-primary)]"
                />
                <label for="testnet" class="text-sm font-medium text-text-secondary opacity-50 cursor-not-allowed" @click.stop>Testnet</label>
              </div>
              <div class="flex items-center gap-3">
                <input
                  type="radio"
                  id="custom"
                  name="network"
                  value="custom"
                  :checked="networkStore.networkType === 'custom'"
                  @change="networkStore.setNetworkType('custom')"
                  @click.stop
                  class="h-4 w-4 accent-[var(--color-brand-primary)]"
                />
                <label for="custom" class="text-sm font-medium text-text-primary" @click.stop>Custom</label>
              </div>
              <p class="text-xs text-text-secondary">Mainnet and Testnet presets are unavailable during prerelease. Enter both fields for your custom network.</p>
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
                  @click.stop="clearState"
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
            @click="showClearDataModal = false"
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
        <div class="flex justify-end gap-4">
          <button 
            @click="showClearDataModal = false" 
            class="px-4 py-2 rounded-button border border-border-color bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-[var(--qrl-dark)] dark:text-white"
          >
            Cancel
          </button>
          <button
            @click="handleClearData" 
            class="px-4 py-2 rounded-button bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="!canClearData"
          >
            Clear All Data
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
            This will remove password protection from your wallet. Anyone with access to your device will be able to access your funds.
          </p>
          <div v-if="passwordStore.passwordState?.lockedUntil && Date.now() < passwordStore.passwordState.lockedUntil" class="mb-4 p-4 bg-red-100 dark:bg-red-900/30 rounded-button">
            <p class="text-red-600 dark:text-red-400">
              Account is temporarily locked due to too many failed attempts. Please try again later.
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
            Restoring replaces your current address book, settings, password, and
            transaction history. The current state can't be recovered unless you
            backed it up first.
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
              type="password"
              autocomplete="current-password"
              class="w-full px-4 py-2 rounded-button border border-input-border bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
              placeholder="Enter the password used when this backup was created"
              @keydown.enter="canRestore && restoreBackup()"
            />
          </div>

          <label class="flex items-start gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              v-model="restoreAcknowledged"
              class="mt-0.5 h-4 w-4 accent-[var(--color-brand-primary)]"
            />
            <span class="text-xs text-text-secondary text-pretty">
              I understand this will replace my existing wallets, settings,
              password, and transaction history.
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
            {{ restoreBusy ? 'Restoring…' : 'Restore' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { validateCustomNetwork, validateRpcChainId } from '@/helpers/network-config'
import { ref, onMounted, watch, onUnmounted, computed } from 'vue'
import { Key, Network, Lock, Download, Palette, ChevronDown, QrCode, X, Trash2, Bug, Fingerprint, Loader, CheckCircle2, AlertCircle } from 'lucide-vue-next'
import { useThemeStore } from '@/stores/theme'
import { useSettingsStore } from '@/stores/settings'
import type { AddressBookGrouping, AddressBookSort } from '@/helpers/addressBook'
import { usePasswordStore } from '@/stores/password'
import { useNetworkStore } from '@/stores/network'
import { useRouter, useRoute } from 'vue-router'
import {
  encryptBackup,
  decryptBackup,
  applyBackup,
  snapshotLocalStorage,
  downloadBackup,
  suggestedBackupName,
  type EncryptedBackupFile,
} from '@/helpers/backupFile'
import { useToastStore } from '@/stores/toast'

interface SettingSection {
  icon: any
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
    const json = await window.electron.ipcRenderer.invoke('rpc-test', {url:config.endpoint})
    if (generation !== endpointTestGeneration) return
    if (json?.error) throw Error(json.error.message || 'RPC error')
    const actual = validateRpcChainId(json?.result, config.chainId)
    endpointTestStatus.value = 'success'
    endpointTestMessage.value = `Connected · Chain ID ${actual} matches`
  } catch (err) {
    if (generation !== endpointTestGeneration) return
    endpointTestStatus.value = 'failure'
    endpointTestMessage.value = err instanceof Error ? err.message : 'Connection failed'
  }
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

const canRestore = computed(
  () =>
    restoreFileLoaded.value &&
    restorePassword.value.length > 0 &&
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

const readRestoreFile = async (file: File) => {
  restoreError.value = ''
  try {
    const text = await file.text()
    const parsed = JSON.parse(text)
    if (parsed?.type !== 'zond-wallet-backup' || parsed?.Crypto?.kdf !== 'scrypt') {
      throw new Error('Not a Zond wallet backup file')
    }
    restoreFileContent.value = parsed as EncryptedBackupFile
    restoreFileName.value = file.name
    restoreFileLoaded.value = true
  } catch (err) {
    restoreFileLoaded.value = false
    restoreFileContent.value = null
    restoreFileName.value = ''
    restoreError.value =
      err instanceof Error ? err.message : 'Could not read backup file'
  }
}

const restoreBackup = async () => {
  if (!canRestore.value || !restoreFileContent.value || restoreBusy.value) return
  restoreError.value = ''
  restoreBusy.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 0))
    const payload = decryptBackup(restoreFileContent.value, restorePassword.value)
    applyBackup(payload)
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

const refreshBiometricSupport = async () => {
  try {
    const probe = await window.electron.ipcRenderer.invoke('biometric-available')
    biometricSupported.value = Boolean(probe?.supported)
    if (!probe?.hasCredential && settingsStore.biometricEnabled) {
      settingsStore.setBiometricEnabled(false)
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
      await window.electron.ipcRenderer.invoke('biometric-clear')
      settingsStore.setBiometricEnabled(false)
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
    const result = await window.electron.ipcRenderer.invoke('biometric-setup', {
      password: biometricPassword.value,
      reason: 'Enable Touch ID unlock for Zond Wallet',
    })
    if (result?.success) {
      settingsStore.setBiometricEnabled(true)
      showBiometricModal.value = false
      biometricPassword.value = ''
      await refreshBiometricSupport()
    } else {
      biometricError.value = result?.error || 'Failed to enable Touch ID'
    }
  } finally {
    biometricBusy.value = false
  }
}

const router = useRouter()
const route = useRoute()

const isValidPassword = computed(() => {
  console.log('Checking password validity:')
  console.log('- hasPassword:', passwordStore.hasPassword)
  console.log('- newPassword length:', newPassword.value.length)
  console.log('- passwords match:', newPassword.value === confirmPassword.value)
  
  if (!passwordStore.hasPassword) {
    const isValid = newPassword.value.length >= 8 && newPassword.value === confirmPassword.value
    console.log('- isValid (new password):', isValid)
    return isValid
  }
  const isValid = currentPassword.value && newPassword.value.length >= 8 && newPassword.value === confirmPassword.value
  console.log('- isValid (change password):', isValid)
  return isValid
})

const canClearData = computed(() => {
  if (confirmationCode.value !== generatedCode.value) return false
  if (passwordStore.hasPassword) {
    return passwordStore.validatePassword(passwordConfirmation.value)
  }
  return true
})

const canClearPassword = computed(() => {
  console.log('Checking clear password conditions:')
  console.log('- Password state:', passwordStore.passwordState)
  console.log('- Clear password value:', clearPassword.value)
  console.log('- Confirmation checked:', confirmClear.value)
  
  // Only check if account is locked
  if (passwordStore.passwordState?.lockedUntil && Date.now() < passwordStore.passwordState.lockedUntil) {
    return false
  }
  
  // Button is enabled as long as we have a password and confirmation is checked
  return clearPassword.value.length > 0 && confirmClear.value
})

// Generate a random 6-digit code
const generateConfirmationCode = () => {
  generatedCode.value = Math.floor(100000 + Math.random() * 900000).toString()
}

onMounted(() => {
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
  console.log('URL Search params:', urlParams.toString())
  console.log('setPassword param:', urlParams.get('setPassword'))
  
  if (urlParams.get('setPassword') === 'true') {
    console.log('Should show password modal')
    isSecurityExpanded.value = true
    selectedSetting.value = 'Security'
    // Show password modal after a short delay
    setTimeout(() => {
      console.log('Setting showPasswordModal to true')
      showPasswordModal.value = true
      console.log('showPasswordModal is now:', showPasswordModal.value)
    }, 100)
  }
})

// Watch for theme changes from other components
watch(() => themeStore.theme, (newTheme) => {
  selectedTheme.value = newTheme
})

// Watch for password state changes
watch(() => passwordStore.hasPassword, (newValue) => {
  console.log('Password state changed:', newValue)
  console.log('Password store state:', passwordStore.passwordState)
}, { immediate: true })

// Watch for password store state changes
watch(() => passwordStore.passwordState, (newState) => {
  console.log('Password store state changed:', newState)
  console.log('hasPassword:', passwordStore.hasPassword)
}, { deep: true, immediate: true })

// Add a watcher for showPasswordModal
watch(showPasswordModal, (newVal) => {
  console.log('showPasswordModal changed to:', newVal)
})

// Watch for route changes
watch(() => route.query, (query) => {
  console.log('Route query changed:', query)
  if (query.setPassword === 'true') {
    console.log('Should show password modal from route change')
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
    // Clear password state first
    passwordStore.clearPassword()
    // Clear localStorage
    localStorage.clear()
    // Reset settings
    settingsStore.hasChosenNoPassword = false
    settingsStore.showWalletQrCode = true
    settingsStore.saveSettings()
    
    // Reset network settings
    networkStore.resetNetworkSettings()
    networkStore.isDebugMode = false
    networkStore.saveNetworkSettings()
    
    generateConfirmationCode()
    showClearDataModal.value = true
    // Use setTimeout to ensure the modal is rendered before focusing
    setTimeout(() => {
      confirmationInput.value?.focus()
    }, 0)
  } else if (title === 'DEBUG') {
    // Reset app to initial state
    passwordStore.clearPassword()
    localStorage.clear()
    settingsStore.hasChosenNoPassword = false
    settingsStore.showWalletQrCode = true
    settingsStore.saveSettings()
    
    // Redirect to home screen which will show the initial setup
    router.push('/')
  } else {
    // TODO: Implement actual settings functionality
    console.log('Selected setting:', title)
  }
}

const handleClearData = () => {
  if (!canClearData.value) return

  // Clear password state first
  passwordStore.clearPassword()
  
  // Clear localStorage
  localStorage.clear()
  
  // Reset settings
  settingsStore.hasChosenNoPassword = false
  settingsStore.showWalletQrCode = true
  settingsStore.saveSettings()
  
  // Reset network settings
  networkStore.resetNetworkSettings()
  networkStore.isDebugMode = false
  networkStore.saveNetworkSettings()

  // Close modal and reset form
  showClearDataModal.value = false
  confirmationCode.value = ''
  passwordConfirmation.value = ''
  
  // Redirect to home screen which will show the initial setup
  router.push('/')
}

const handleThemeChange = () => {
  console.log('Theme changed to:', selectedTheme.value)
  themeStore.setTheme(selectedTheme.value)
}

const fetchAppVersion = async () => {
  appVersion.value = await window.App.getAppVersion()
}

// Add keyboard event handler
const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && showPasswordModal.value) {
    showPasswordModal.value = false
  }
}

const handleEnterKey = (e: KeyboardEvent) => {
  e.preventDefault() // Prevent form submission
  if (confirmationCode.value === generatedCode.value) {
    handleClearData()
  }
}

const handlePasswordChange = () => {
  console.log('handlePasswordChange called')
  console.log('isValidPassword:', isValidPassword.value)
  console.log('newPassword:', newPassword.value)
  console.log('hasPassword before change:', passwordStore.hasPassword)
  console.log('passwordState before change:', passwordStore.passwordState)

  if (!isValidPassword.value) {
    console.log('Password is not valid')
    return
  }

  try {
    if (!passwordStore.hasPassword) {
      console.log('Setting initial password')
      passwordStore.setPassword(newPassword.value)
      console.log('Password set, updating settings')
      settingsStore.setNoPasswordChoice(false)
      console.log('Settings updated')
    } else {
      console.log('Changing existing password')
      if (!passwordStore.validatePassword(currentPassword.value)) {
        console.log('Current password is incorrect')
        return
      }
      passwordStore.setPassword(newPassword.value)
    }

    // Reset form and close modal
    currentPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    showPasswordModal.value = false
    
    // Force settings to save and reload password state
    settingsStore.saveSettings()
    passwordStore.loadPasswordState()
    
    console.log('Password change completed successfully')
    console.log('hasPassword after change:', passwordStore.hasPassword)
    console.log('passwordState after change:', passwordStore.passwordState)

    // If this was initial setup, redirect back to home
    if (route.query.isInitialSetup === 'true') {
      router.push('/')
    }
  } catch (error) {
    console.error('Error in handlePasswordChange:', error)
  }
}

const handleClearPassword = () => {
  console.log('handleClearPassword called')
  console.log('Password state before clear:', passwordStore.passwordState)
  console.log('hasPassword before clear:', passwordStore.hasPassword)
  console.log('Clear password value:', clearPassword.value)
  console.log('Confirmation checked:', confirmClear.value)
  console.log('canClearPassword:', canClearPassword.value)

  if (!canClearPassword.value) {
    console.log('Cannot clear password - conditions not met')
    return
  }

  // Validate password only when button is clicked
  if (!passwordStore.validatePassword(clearPassword.value)) {
    console.log('Password validation failed')
    // Show error message
    alert('Incorrect password. Please try again.')
    return
  }

  try {
    console.log('Clearing password...')
    // Clear password and force state update
    passwordStore.clearPassword()
    // Force reload password state
    passwordStore.loadPasswordState()
    
    console.log('Password state after clear:', passwordStore.passwordState)
    console.log('hasPassword after clear:', passwordStore.hasPassword)
    
    // Update settings
    settingsStore.setNoPasswordChoice(true)
    settingsStore.saveSettings()
    
    // Reset form and close modal
    clearPassword.value = ''
    confirmClear.value = false
    showClearPasswordModal.value = false
    
    // Force UI update by toggling security section
    isSecurityExpanded.value = false
    setTimeout(() => {
      isSecurityExpanded.value = true
    }, 0)
    
    console.log('Password cleared successfully')
  } catch (error) {
    console.error('Error clearing password:', error)
  }
}

// Add clearState function
const clearState = () => {
  // Clear all localStorage items
  localStorage.clear()
  
  // Reset network store state
  networkStore.resetNetworkSettings()
  networkStore.isDebugMode = false
  networkStore.saveNetworkSettings()
  
  // Reset settings
  settingsStore.hasChosenNoPassword = false
  settingsStore.showWalletQrCode = true
  settingsStore.saveSettings()
  
  // Clear password state
  passwordStore.clearPassword()
  
  // Reload the page
  window.location.reload()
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