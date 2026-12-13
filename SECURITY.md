# Security Policy

## Supported Versions

Only the latest release receives security fixes.

## Reporting Vulnerabilities

Please report security vulnerabilities to **security@theqrl.org**.

Do not open public issues for security vulnerabilities. We follow coordinated disclosure: please give us reasonable time to investigate and ship a fix before any public disclosure.

## Scope

Zond Gateway is a desktop address book and signing gateway for QRL v2.0 networks: it stores addresses, builds and broadcasts transactions, and does not store signing keys. This policy covers the application in this repository: the main process, the preload bridge, the renderer, the wallet-file and backup formats, the air-gap (Latch) request and reply handling, and the build and release pipeline.

Out of scope here, and reported to their own projects:

- the Latch offline signer;
- `@theqrl/wallet.js`, `@theqrl/web3-qrl-accounts` and the cryptographic primitives they use;
- go-qrl nodes and RPC endpoints.

## Security model

The properties the application is designed to hold, and the limits of each, are described in the README under "Security model". In brief:

- no seed, mnemonic or signing key is written to disk, logged or sent between processes;
- the transaction that is signed is the one that was reviewed;
- the RPC endpoint, the offline signer's reply, wallet files and backup files are untrusted input;
- the app password is a screen lock and does not protect funds.

A report that shows one of these properties failing is in scope whatever the route.

## Known limitations

- A process running as the same OS user, or anyone able to alter the installed application, is outside what the wallet can defend against.
- The app password does not encrypt the address book or history on disk.
- Touch ID is checked by the application; the keychain item is not bound to biometric presence.
- Release installers are signed only when the release environment holds signing credentials. Verify downloads with the published checksums and attestation.
