# Zond Wallet


## Custom networks during prerelease

Mainnet and Testnet presets are disabled. In Settings → Network Settings, enter both a custom RPC endpoint and its Chain ID. Chain IDs accept decimal or `0x`-prefixed hexadecimal and are saved as exact hexadecimal strings, from 1 through 2^64−1. RPC URLs must use HTTP or HTTPS.

Use Test to compare the endpoint's reported Chain ID with your configured value. The wallet also checks the Chain ID before preparing a transaction and before broadcasting. An RPC response is not independent proof of a network's identity; obtain the expected Chain ID from a trusted source. Old preset selections do not activate an endpoint, and older custom settings need a Chain ID before connecting.

## Transaction signing and Latch compatibility

Transactions are signed over the 64-byte Keccak-512 digest that go-qrl requires, using `@theqrl/web3-qrl-accounts` 6.0.0. Version 1.x of that library signs and verifies the earlier 32-byte Keccak-256 digest: its transactions are not valid under the current rules, and it rejects replies from a Latch signer built with 6.0.0. Keep this wallet and Latch on the same major version of the library. Transaction hashes returned by the node are 64 bytes.

Run the tests, which pin the digest and check a Latch-signed reply, with:

```sh
node --test tests/*.test.mjs
```

## Local test builds

Use Node 22.12 or newer and pnpm 10.0.0. Test packaging uses `electron-builder.test.ts`, keeps the existing app ID/data location, and never publishes. The installed app uses the existing **Zond Wallet** name; archive filenames identify the test build and the target architecture. Use disposable wallets and a separate OS account/profile when testing alongside an existing installation.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run build:test
node scripts/test-build-checksums.mjs
```

The install deliberately skips lifecycle hooks. `build:test` explicitly compiles and stages the bundled runtime, then packages the current platform. Staging rejects external runtime imports rather than fetching an unlocked second dependency tree. Frontend dependencies are already compiled into the renderer.

After compiling/staging, this command produces cross-platform archives on macOS:

```sh
pnpm run package:test --mac --win --linux --x64 --arm64
node scripts/test-build-checksums.mjs
```

Outputs are in `dist/test-builds`: macOS DMG/ZIP, Windows ZIP and Linux tar.gz. macOS packages have local ad-hoc signatures and are not notarized; Windows packages are unsigned and omit executable resource editing to allow cross-platform packaging. Expect OS trust warnings. These are testing artifacts, not production releases. Linux AppImage/deb builds require a Linux host or container.

The test build sets the build-time RPC value to localhost; network presets remain disabled and users configure their own custom RPC and chain ID. No private testing endpoint is included. `BUILD-INFO.json` records the source revision and whether it includes uncommitted changes; `SHA256SUMS.txt` hashes the deliverables.

The existing `make:release` script commits, tags and pushes. Do not use it for test builds. The existing tag-triggered release workflow is separate from local test packaging.
