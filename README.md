# Zond Gateway

Zond Gateway (formerly Zond Wallet) is an address book and signing gateway for QRL v2.0 networks. It keeps a list of your addresses, shows their balances and history, builds transactions for you to review, and broadcasts them once signed. It does not hold your keys: a seed is supplied only at the moment of signing, or signing is handed to [Latch](https://github.com/theQRL/latch) on an offline phone, and the address book contains only public account information.

Because Zond Gateway stores no keys, it cannot restore a lost one. Each wallet's seed or mnemonic exists only in the backups you make when you create or import it; if every copy is lost, the funds at that address are lost permanently.

Upgrading from Zond Wallet: on first run Zond Gateway moves the old `zond-wallet` data folder to `zond-gateway`, so the address book, history and settings carry over. Touch ID unlock has to be switched on again in Settings. The old application is not removed; delete it yourself. Backup files made by Zond Wallet still restore.

## Networks

Zond Gateway starts on **Testnet**, the QRL v2.0 RC1 Testnet:

| | |
|---|---|
| Chain ID | 32382 (`0x7e7e`) |
| RPC endpoint | `https://rc1-rpc.qrl.dev:8545` |

These values are defined once, in `src/renderer/helpers/network-config.ts`. The Chain ID is the one in the testnet's `genesis.json`. Mainnet does not exist yet and cannot be selected.

The endpoint is a public node reached over HTTPS. It is still not trusted: it can show wrong balances, fees or confirmations, but it cannot change what you sign (see Security model). To use your own node instead, choose **Custom** in Settings → Network Settings and enter its RPC endpoint and Chain ID. Chain IDs accept decimal or `0x`-prefixed hexadecimal and are saved as exact hexadecimal strings, from 1 through 2^64−1. RPC URLs must use HTTP or HTTPS. A saved custom network is kept when you switch back to Testnet.

Use Test to compare a custom endpoint's reported Chain ID with your configured value. On every network Zond Gateway checks the endpoint's Chain ID before preparing a transaction and before broadcasting. An RPC response is not independent proof of a network's identity; obtain the expected Chain ID from a trusted source. An installation that already has a custom network keeps it; one with an incomplete custom network, or an old Mainnet selection, stays unconfigured until you choose a network.

## Tokens, NFTs and contract calls

Open a wallet and choose **Tokens & NFTs**, or select that operation under **Send**. Choose QRC-20 or QRC-721, enter the contract address and select **Import**. Gateway saves the contract address and type in the address book for that wallet and chain ID. The encrypted address-book backup includes these entries. The × button forgets an entry without affecting the contract.

- For QRC-20, enter an amount in token units. Review shows the exact base units too.
- For QRC-721, select an item from the collection or enter its token ID and check ownership. Collections without enumeration require a token ID. Inline JSON and embedded raster artwork display locally. Select an NFT and choose **Load metadata** or **Load artwork** to review an external host. **Deny** skips the request, **Allow once** permits that host until Gateway quits, and **Always allow** remembers the exact host across restarts. Revoke either grant under **Settings → External NFT media**. Approved hosts can load automatically when browsing a collection and can see your IP address and the requested URL.
- IPFS links use the same HTTPS gateway as Web3 Wallet (ipfs.io) under the same permission rules. A different image host requires its own approval. Gateway accepts public IPv4 destinations on HTTPS port 443, rejects redirects, and limits metadata to 256 KiB and raster artwork to 4 MiB.
- For a native or asset transfer, **Look up a QRNS name** accepts an ASCII .qrl name and a trusted registry address. Check the resolved address before selecting it. The last successful registry is remembered locally per chain ID.
- Under **Call a contract**, **Read / simulate without signing** uses the selected wallet as the caller and displays the raw result. An empty amount means zero for simulation. Signing requires an explicit amount. Use QRL ABI data with 64-byte words and Keccak-512 selectors.

A token transfer is a contract call with zero native value. Check the contract, asset recipient, amount or token ID, and network fee. A successful simulation cannot guarantee execution. Anyone can deploy a contract that copies a familiar name or symbol.

## Encrypted QRL v2.0 wallet files

**Download** on the new wallet screen saves one account in the canonical go-qrl v1 keystore. Argon2id uses 256 MiB plus overhead. AES-256-GCM protects the raw extended seed. Keep the exact file passphrase, including spaces and Unicode spelling, separate from the app password. The address and key ID are public.

Import and transaction unlock accept standard and light go-qrl files, earlier bare and wrapped Latch wallet files and supported legacy v3 files. Verify the full address before use. **Show QR** keeps the Latch transfer format. Address-book backups contain no signing keys.

For a QRL Web3 Wallet `qrl-wallet-backup-YYYY-MM-DD.json` backup (format 0.1.1), use **Add Wallet**, choose one software account and enter the original extension password. Repeat for other accounts. On the Send screen, open the signing method beside the balance and choose **Wallet file**. Gateway finds the matching account in the same backup. Gateway verifies the address against the decrypted seed and discards the secret after use. Keep the backup for signing. Extension settings and hardware accounts are skipped.

## Transaction signing and Latch compatibility

Transactions are signed over the 64-byte Keccak-512 digest that go-qrl requires, using `@theqrl/web3-qrl-accounts` 6.0.0. Version 1.x of that library signs and verifies the earlier 32-byte Keccak-256 digest: its transactions are not valid under the current rules, and it rejects replies from a Latch signer built with 6.0.0. Keep Zond Gateway and Latch on the same major version of the library. Transaction hashes returned by the node are 64 bytes.

The transaction hash shown and stored by Zond Gateway is computed locally from the signed bytes. The hash the RPC endpoint returns is only compared with it.

## Security model

- **The address book stores no seeds.** A seed or mnemonic is held in memory while a wallet is created or imported, or for one transaction after you unlock a wallet, and is then discarded. An explicitly downloaded wallet file contains an encrypted seed. Protect that file and its passphrase.
- **What you review is what is signed.** A send builds one frozen draft before any network call. The review dialog and the offline-phone request are rendered from that draft, the form is locked while it exists, and local signing refuses a seed that does not control the draft's sender.
- **The RPC endpoint is not trusted.** It supplies the nonce, fees, gas estimate and receipts. Values are decoded strictly (a missing value is an error, never zero), the review dialog shows the exact maximum fee, chain ID, nonce and gas limit, and unusual fees must be acknowledged. A transaction is shown as confirmed or failed only from a receipt for its own hash with an explicit status, read on the chain it was sent on. Prefer an HTTPS endpoint you run or trust.
- **The app password is a screen lock.** It hides the address book and history from someone using this computer. It does not encrypt anything and does not protect funds; the seed handling above does. The password is stored as a salted scrypt hash, failed attempts are counted across restarts with an increasing delay, and it is not included in backups.
- **Touch ID unlock (macOS)** keeps the app password in the OS keychain and releases it to the application after a Touch ID prompt. It is removed when the password is changed or cleared, when all data is cleared, and when a backup is restored.
- **The page is contained.** It runs sandboxed with a content policy that allows only its own files, cannot navigate or open windows, is granted only the camera and clipboard-write permissions, and reaches the main process through a short list of named operations. Network requests go through the main process, which restricts RPC calls to configured endpoints and NFT media to approved hosts. Neither follows redirects.
- **Backups are untrusted input.** A backup is decrypted with bounded parameters and every restored value is validated. Restoring requires the current app password and shows what the file contains (including its RPC endpoint) before anything is replaced. Check restored addresses if the file came from someone else.

Addresses are shown, copied and encoded in QR codes in checksummed (mixed-case) form. A checksummed address that is mistyped is rejected; an all-lowercase one cannot be checked, so Zond Gateway asks you to confirm a lowercase recipient that is not in your address book.

Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## Development checks

Use the Node version in `.nvmrc` and the pnpm version pinned in `package.json`.
Electron Vite 6 builds the main process, preload and renderer with Vite 8.
All three resolve path aliases directly from `tsconfig.json`.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run check          # lint, type check, tests
pnpm run audit:runtime  # advisories in what ships
node scripts/check-electron-support.mjs
pnpm run compile:app    # production build without packaging or publishing
```

The tests pin the signing digest, check a Latch-signed reply and every way a reply may differ from its request, and cover draft construction, unit conversion, the password store, the transaction store and the backup format. CI runs the same checks on every push and before a release is packaged, lints the workflows themselves with actionlint and zizmor, and fails if the pinned Electron major is no longer supported.

## Releases

A release is built by `.github/workflows/release.yml` when a `v*` tag matching the `package.json` version is pushed. The build jobs have a read-only token. A separate job, which runs no project code, publishes a **draft** release with the installers, `SHA256SUMS.txt` and a build provenance attestation. A maintainer reviews and publishes the draft.

Signing uses these secrets from the `release-signing` environment when they are set; without them the installers are unsigned:

| Secret | Purpose |
|---|---|
| `CSC_LINK`, `CSC_KEY_PASSWORD` | macOS Developer ID certificate and its password (given to the macOS build only) |
| `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD` | Windows code-signing certificate and its password (given to the Windows build only) |
| `APPLE_API_KEY`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER` | App Store Connect API key for notarization |

Without the macOS certificate the application carries an ad-hoc signature only. It runs, but it is not notarized, so Gatekeeper blocks a downloaded copy until the user allows it under System Settings › Privacy & Security › Open Anyway, or removes the quarantine flag with `xattr -dr com.apple.quarantine "/Applications/Zond Gateway.app"`.

Packaged builds have the Electron fuses set so the binary cannot be run as a Node interpreter, ignores `NODE_OPTIONS` and `--inspect`, loads only its own ASAR archive and verifies that archive's integrity.

To verify a download:

```sh
shasum -a 256 -c SHA256SUMS.txt --ignore-missing
gh attestation verify <installer> --repo theQRL/zond-gateway
```

## Local test builds

Use Node 22.22.2 or newer on the 22 line (or 24.15+, or 26+) and pnpm 10.0.0. Test packaging uses `electron-builder.test.ts`, uses the same app ID and data location as a release build, and never publishes. The installed app is named **Zond Gateway**; archive filenames identify the test build and the target architecture. Use disposable wallets and a separate OS account/profile when testing alongside an existing installation.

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

The test build uses the same default network as a release build. `BUILD-INFO.json` records the source revision and whether it includes uncommitted changes; `SHA256SUMS.txt` hashes the deliverables.

The existing `make:release` script commits, tags and pushes. Do not use it for test builds. The tag-triggered release workflow (see Releases) is separate from local test packaging.
