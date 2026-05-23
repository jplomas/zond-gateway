<template>
  <div class="max-w-2xl mx-auto">
    <div class="bg-card-bg rounded-xl p-6 border border-border-color">
      <h2 class="text-xl font-semibold text-text-primary mb-6">Settings</h2>
      
      <div class="space-y-4">
        <!-- Appearance Settings -->
        <div class="mb-8">
          <h2 class="text-xl font-semibold mb-4">Appearance</h2>
          
          <!-- QR Code Visibility -->
          <div class="bg-bg-secondary rounded-lg p-4 flex items-center justify-between border border-border-color mb-4">
            <div class="flex items-center gap-4">
              <div class="p-2 bg-accent-color rounded-lg">
                <QrCode class="w-5 h-5 text-button-primary-text" />
              </div>
              <div class="text-left">
                <div class="text-text-primary font-medium">Wallet QR Code</div>
                <div class="text-text-secondary text-sm">Show QR code in wallet details</div>
              </div>
            </div>
            <div class="w-11 flex-shrink-0">
              <button
                @click="settingsStore.toggleWalletQrCode"
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                :class="[
                  settingsStore.showWalletQrCode 
                    ? 'bg-[var(--button-primary-bg)]' 
                    : 'bg-gray-200 dark:bg-gray-700'
                ]"
              >
                <span
                  class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
                  :class="[
                    settingsStore.showWalletQrCode 
                      ? 'translate-x-6' 
                      : 'translate-x-1'
                  ]"
                />
              </button>
            </div>
          </div>
          
          <!-- Theme Toggle -->
          <div class="bg-bg-secondary rounded-lg p-4 flex items-center justify-between border border-border-color">
            <div class="flex items-center gap-4">
              <div class="p-2 bg-accent-color rounded-lg">
                <Palette class="w-5 h-5 text-button-primary-text" />
              </div>
              <div class="text-left">
                <div class="text-text-primary font-medium">Theme</div>
                <div class="text-text-secondary text-sm">Choose your preferred theme</div>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <div class="relative">
                <select 
                  v-model="selectedTheme" 
                  @change="handleThemeChange"
                  class="bg-input-bg text-input-text border border-input-border rounded-md px-3 py-1.5 text-sm appearance-none pr-10"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System</option>
                </select>
                <div class="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                  <ChevronDown class="w-4 h-4 text-text-secondary" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-for="setting in settings" :key="setting.title">
          <button
            @click="handleSettingClick(setting.title)"
            class="w-full bg-bg-secondary rounded-lg p-4 flex flex-col hover:bg-accent-secondary/10 transition-colors border border-border-color"
          >
            <div class="flex items-center justify-between w-full">
              <div class="flex items-center gap-4">
                <div class="p-2 bg-accent-color rounded-lg">
                  <component :is="setting.icon" class="w-5 h-5 text-button-primary-text" />
                </div>
                <div class="text-left">
                  <div class="text-text-primary font-medium">{{ setting.title }}</div>
                  <div class="text-text-secondary text-sm">{{ setting.description }}</div>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <div class="text-accent-secondary">{{ setting.action }}</div>
                <ChevronDown 
                  v-if="setting.title === 'Security' || setting.title === 'Network Settings'"
                  class="w-4 h-4 text-accent-secondary transition-transform duration-200"
                  :class="{ 
                    'rotate-180': setting.title === 'Security' ? isSecurityExpanded : isNetworkExpanded 
                  }"
                />
              </div>
            </div>

            <div v-if="isSecurityExpanded && setting.title === 'Security'" class="mt-4 space-y-6">
              <div class="flex justify-between items-center w-full pl-12">
                <div class="flex items-center gap-4">
                  <div class="p-2 bg-accent-color/50 rounded-lg">
                    <Lock class="w-4 h-4 text-button-primary-text" />
                  </div>
                  <div class="text-left">
                    <div class="text-text-primary font-medium text-sm">Password Protection</div>
                    <div class="text-text-secondary text-xs">Set or change your wallet password</div>
                  </div>
                </div>
                <button
                  @click.stop="showPasswordModal = true"
                  class="px-4 py-2 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] rounded-lg hover:bg-[var(--button-hover-bg)] transition-colors text-sm whitespace-nowrap ml-8"
                >
                  {{ passwordStore.hasPassword ? 'Change Password' : 'Set Password' }}
                </button>
              </div>

              <div v-if="passwordStore.hasPassword" class="border-t border-border-color pt-6">
                <div class="flex justify-between items-center w-full pl-12">
                  <div class="flex items-center gap-4">
                    <div class="p-2 bg-accent-color/50 rounded-lg">
                      <Lock class="w-4 h-4 text-button-primary-text" />
                    </div>
                    <div class="text-left">
                      <div class="text-text-primary font-medium text-sm">Clear Password</div>
                      <div class="text-text-secondary text-xs">Remove password protection from your wallet</div>
                    </div>
                  </div>
                  <button
                    @click.stop="showClearPasswordModal = true"
                    class="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-sm whitespace-nowrap ml-8"
                  >
                    Clear Password
                  </button>
                </div>
              </div>

              <div
                v-if="passwordStore.hasPassword && biometricSupported"
                class="border-t border-border-color pt-6"
              >
                <div class="flex justify-between items-center w-full pl-12">
                  <div class="flex items-center gap-4">
                    <div class="p-2 bg-accent-color/50 rounded-lg">
                      <Fingerprint class="w-4 h-4 text-button-primary-text" />
                    </div>
                    <div class="text-left">
                      <div class="text-text-primary font-medium text-sm">Touch ID Unlock</div>
                      <div class="text-text-secondary text-xs">
                        Use Touch ID instead of typing your password. Password is held in
                        the macOS keychain and only released after a successful biometric prompt.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    @click.stop="toggleBiometric"
                    :disabled="biometricBusy"
                    class="px-4 py-2 rounded-lg text-sm whitespace-nowrap ml-8 transition-colors disabled:opacity-50"
                    :class="[
                      settingsStore.biometricEnabled
                        ? 'bg-red-600 hover:bg-red-700 text-white'
                        : 'bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)]'
                    ]"
                  >
                    {{ settingsStore.biometricEnabled ? 'Disable Touch ID' : 'Enable Touch ID' }}
                  </button>
                </div>
              </div>
            </div>

            <div v-if="isNetworkExpanded && setting.title === 'Network Settings'" class="mt-4 space-y-6">
              <div class="flex flex-col gap-4 pl-12">
                <div class="flex items-center gap-4">
                  <div class="p-2 bg-accent-color/50 rounded-lg">
                    <Network class="w-4 h-4 text-button-primary-text" />
                  </div>
                  <div class="text-left">
                    <div class="text-text-primary font-medium text-sm">Network Connection</div>
                    <div class="text-text-secondary text-xs">Choose your preferred network</div>
                  </div>
                </div>

                <div class="space-y-4 pl-14" @click.stop>
                  <div class="flex items-center gap-3">
                    <input
                      type="radio"
                      id="mainnet"
                      name="network"
                      value="mainnet"
                      :checked="networkStore.networkType === 'mainnet'"
                      @change="networkStore.setNetworkType('mainnet')"
                      @click.stop
                      class="h-4 w-4 border-gray-300 text-primary focus:ring-primary"
                    />
                    <label for="mainnet" class="text-sm font-medium text-text-primary" @click.stop>Mainnet</label>
                  </div>
                  <div class="flex items-center gap-3">
                    <input
                      type="radio"
                      id="testnet"
                      name="network"
                      value="testnet"
                      :checked="networkStore.networkType === 'testnet'"
                      @change="networkStore.setNetworkType('testnet')"
                      @click.stop
                      class="h-4 w-4 border-gray-300 text-primary focus:ring-primary"
                    />
                    <label for="testnet" class="text-sm font-medium text-text-primary" @click.stop>Testnet</label>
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
                      class="h-4 w-4 border-gray-300 text-primary focus:ring-primary"
                    />
                    <label for="custom" class="text-sm font-medium text-text-primary" @click.stop>Custom</label>
                  </div>
                  <div v-if="networkStore.networkType === 'custom'" class="mt-4" @click.stop>
                    <input
                      type="text"
                      placeholder="127.0.0.1"
                      :value="networkStore.customEndpoint"
                      @input="networkStore.setCustomEndpoint(($event.target as HTMLInputElement).value)"
                      @click.stop
                      class="w-full px-3 py-2 border border-border-color rounded-md bg-background text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>
            </div>

            <!-- Debug Settings Content -->
            <div v-if="isDebugExpanded && setting.title === 'Debug Settings'" class="mt-4 space-y-6">
              <div class="flex flex-col gap-4 pl-12">
                <!-- Debug Mode Toggle -->
                <div class="flex items-center gap-4">
                  <div class="p-2 bg-amber-500/20 rounded-lg">
                    <Bug class="w-4 h-4 text-amber-500" />
                  </div>
                  <div class="text-left flex-grow">
                    <div class="text-text-primary font-medium text-sm">Debug Mode</div>
                    <div class="text-text-secondary text-xs">Toggle API debug mode for testing</div>
                  </div>
                  <button
                    @click.stop="networkStore.toggleDebugMode"
                    class="p-2 text-sm rounded-lg border border-amber-500 hover:bg-amber-500/10 transition-colors"
                    :class="[
                      networkStore.isDebugMode 
                        ? 'text-amber-500 bg-amber-500/10' 
                        : 'text-amber-500'
                    ]"
                  >
                    <span class="flex items-center gap-1">
                      <Bug class="w-4 h-4" />
                      {{ networkStore.isDebugMode ? 'ON' : 'OFF' }}
                    </span>
                  </button>
                </div>

                <!-- Clear State Button -->
                <div class="flex items-center gap-4">
                  <div class="p-2 bg-red-500/20 rounded-lg">
                    <Trash2 class="w-4 h-4 text-red-500" />
                  </div>
                  <div class="text-left flex-grow">
                    <div class="text-text-primary font-medium text-sm">Clear Application State</div>
                    <div class="text-text-secondary text-xs">Reset the application to its initial state</div>
                  </div>
                  <button
                    @click.stop="clearState"
                    class="p-2 text-sm text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 border border-red-500 rounded-lg hover:bg-red-500/10"
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>
          </button>
        </div>

        <button
          @click="handleSettingClick('Clear All Data')"
          class="w-full bg-bg-secondary rounded-lg p-4 flex items-center justify-between hover:bg-accent-secondary/10 transition-colors border border-border-color"
        >
          <div class="flex items-center gap-4">
            <div class="p-2 bg-accent-color rounded-lg">
              <Trash2 class="w-5 h-5 text-button-primary-text" />
            </div>
            <div class="text-left">
              <div class="text-text-primary font-medium">Clear All Data</div>
              <div class="text-text-secondary text-sm">Delete all wallets, settings, and passwords</div>
            </div>
          </div>
          <div class="text-red-500 hover:text-red-600 transition-colors">Clear</div>
        </button>
      </div>

      <!-- Version Info -->
      <div class="mt-8 pt-6 border-t border-border-color">
        <div class="text-text-secondary text-sm">
          Version: {{ appVersion }}
        </div>
      </div>
    </div>

    <!-- Clear Data Confirmation Modal -->
    <div v-if="showClearDataModal" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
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
          <div class="text-2xl font-bold text-center mb-4 bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono tracking-wider text-gray-900 dark:text-white">
            {{ generatedCode }}
          </div>
          <input
            ref="confirmationInput"
            v-model="confirmationCode"
            type="text"
            placeholder="Enter 6-digit code"
            class="w-full px-4 py-2 rounded-lg border border-border-color bg-input-bg text-gray-900 dark:text-text-primary focus:outline-none focus:border-[var(--qrl-dark)] dark:focus:border-[var(--qrl-dark)]"
            maxlength="6"
            @keydown.enter="handleEnterKey"
          />
          <div v-if="passwordStore.hasPassword" class="mt-4">
            <label for="passwordConfirmation" class="block text-sm font-medium text-text-primary mb-1">Enter your password to confirm</label>
            <input
              id="passwordConfirmation"
              v-model="passwordConfirmation"
              type="password"
              class="w-full px-4 py-2 rounded-lg border border-border-color bg-input-bg text-[var(--qrl-dark)] dark:text-text-secondary focus:outline-none focus:border-[var(--qrl-dark)] dark:focus:border-[var(--qrl-dark)]"
              placeholder="Enter your password"
            />
          </div>
        </div>
        <div class="flex justify-end gap-4">
          <button 
            @click="showClearDataModal = false" 
            class="px-4 py-2 rounded-lg border border-border-color bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-[var(--qrl-dark)] dark:text-white"
          >
            Cancel
          </button>
          <button
            @click="handleClearData" 
            class="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="!canClearData"
          >
            Clear All Data
          </button>
        </div>
      </div>
    </div>

    <!-- Password Management Modal -->
    <div v-if="showPasswordModal" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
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
              class="w-full px-4 py-2 rounded-lg border border-border-color bg-input-bg text-[var(--qrl-dark)] dark:text-text-secondary focus:outline-none focus:ring-2 focus:ring-[var(--qrl-dark)]"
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
              class="w-full px-4 py-2 rounded-lg border border-border-color bg-input-bg text-[var(--qrl-dark)] dark:text-text-secondary focus:outline-none focus:ring-2 focus:ring-[var(--qrl-dark)]"
              placeholder="Enter current password"
              @keydown.enter="isValidPassword && handlePasswordChange()"
            />
            <label for="newPassword" class="block text-sm font-medium text-text-primary mb-1 mt-4">New Password</label>
            <input
              id="newPassword"
              v-model="newPassword"
              type="password"
              class="w-full px-4 py-2 rounded-lg border border-border-color bg-input-bg text-[var(--qrl-dark)] dark:text-text-secondary focus:outline-none focus:ring-2 focus:ring-[var(--qrl-dark)]"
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
              class="w-full px-4 py-2 rounded-lg border border-border-color bg-input-bg text-[var(--qrl-dark)] dark:text-text-secondary focus:outline-none focus:ring-2 focus:ring-[var(--qrl-dark)]"
              placeholder="Confirm password"
              @keydown.enter="isValidPassword && handlePasswordChange()"
            />
          </div>
        </div>

        <div class="flex justify-end gap-4 mt-6">
          <button
            @click="showPasswordModal = false"
            class="px-4 py-2 rounded-lg border border-border-color bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-[var(--qrl-dark)] dark:text-white"
          >
            Cancel
          </button>
          <button
            @click="handlePasswordChange"
            class="px-4 py-2 rounded-lg bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] hover:bg-[var(--button-hover-bg)] disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="!isValidPassword"
          >
            {{ passwordStore.hasPassword ? 'Change Password' : 'Set Password' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Enable Touch ID Modal -->
    <div v-if="showBiometricModal" class="fixed inset-0 bg-white/80 dark:bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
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
          class="w-full px-4 py-2 rounded-lg border border-input-border bg-input-bg text-input-text focus:outline-2 -outline-offset-1 focus:outline-[var(--accent-color)]"
          @keydown.enter="confirmEnableBiometric"
        />
        <div v-if="biometricError" class="mt-2 p-2 rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm">
          {{ biometricError }}
        </div>
        <div class="mt-6 flex justify-end gap-3">
          <button
            type="button"
            @click="showBiometricModal = false"
            class="px-4 py-2 rounded-lg border border-border-color bg-gray-100 dark:bg-bg-secondary hover:bg-gray-200 dark:hover:bg-[var(--nav-hover-bg)] text-text-primary"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="confirmEnableBiometric"
            :disabled="biometricBusy || !biometricPassword"
            class="px-4 py-2 rounded-lg bg-[var(--button-primary-bg)] hover:bg-[var(--button-hover-bg)] text-[var(--button-primary-text)] disabled:opacity-50 flex items-center gap-2"
          >
            <Fingerprint class="w-4 h-4" />
            Enable
          </button>
        </div>
      </div>
    </div>

    <!-- Clear Password Confirmation Modal -->
    <div v-if="showClearPasswordModal" class="fixed inset-0 bg-white/80 dark:bg-black/10 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-auto">
      <div class="bg-white dark:bg-card-bg rounded-xl p-6 border border-border-color max-w-md w-full shadow-xl">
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
          <div v-if="passwordStore.passwordState?.lockedUntil && Date.now() < passwordStore.passwordState.lockedUntil" class="mb-4 p-4 bg-red-100 dark:bg-red-900/30 rounded-lg">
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
                class="w-full px-4 py-2 rounded-lg border border-border-color bg-input-bg text-gray-900 dark:text-text-primary focus:outline-none focus:border-[var(--qrl-dark)] dark:focus:border-[var(--qrl-dark)]"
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
            class="px-4 py-2 rounded-lg border border-border-color bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-[var(--qrl-dark)] dark:text-white"
          >
            Cancel
          </button>
          <button
            @click="handleClearPassword" 
            class="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="!canClearPassword"
          >
            Clear Password
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, onUnmounted, computed } from 'vue'
import { Key, Network, Lock, Download, Palette, ChevronDown, QrCode, X, Trash2, Bug, Fingerprint } from 'lucide-vue-next'
import { useThemeStore } from '@/stores/theme'
import { useSettingsStore } from '@/stores/settings'
import { usePasswordStore } from '@/stores/password'
import { useNetworkStore } from '@/stores/network'
import { useRouter, useRoute } from 'vue-router'

interface SettingSection {
  icon: any
  title: string
  description: string
  action: string
}

const settings: SettingSection[] = [
  {
    icon: Key,
    title: 'Backup Wallet',
    description: 'Export your wallet seed phrase',
    action: 'Backup',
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
const themeStore = useThemeStore()
const settingsStore = useSettingsStore()
const passwordStore = usePasswordStore()
const networkStore = useNetworkStore()
const selectedTheme = ref<'light' | 'dark' | 'system'>(themeStore.theme)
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
    networkStore.setNetworkType('mainnet')
    networkStore.setCustomEndpoint('127.0.0.1')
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
  networkStore.setNetworkType('mainnet')
  networkStore.setCustomEndpoint('127.0.0.1')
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
  networkStore.setNetworkType('mainnet')
  networkStore.setCustomEndpoint('127.0.0.1')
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