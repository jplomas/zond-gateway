import {
  author as _author,
  description,
  displayName,
  main,
  name,
  resources,
  version,
} from './package.json'

import { getDevFolder } from './src/lib/electron-app/release/utils/path'

const author = _author?.name ?? _author
const currentYear = new Date().getFullYear()
const authorInKebabCase = author.replace(/\s+/g, '-')
const appId = `com.${authorInKebabCase}.${name}`.toLowerCase()

const artifactName = [`${name}-v${version}`, '-${os}.${ext}'].join('')

export default {
  appId,
  productName: displayName,
  copyright: `Copyright © ${currentYear} — ${author}`,

  directories: {
    app: getDevFolder(main),
    output: `dist/v${version}`,
  },

  // Build-time switches that remove ways to run other code under the
  // application's identity. Flipped in the packaged binary; a build that
  // cannot apply them fails.
  electronFuses: {
    runAsNode: false,
    enableNodeOptionsEnvironmentVariable: false,
    enableNodeCliInspectArguments: false,
    enableEmbeddedAsarIntegrityValidation: true,
    onlyLoadAppFromAsar: true,
    // The page is loaded from file://, which needs these privileges.
    grantFileProtocolExtraPrivileges: true,
    // Flipping the fuses edits the binary, which invalidates the ad-hoc
    // signature Electron ships with; Apple Silicon refuses to run a binary
    // whose signature is invalid. Re-apply an ad-hoc signature so a build
    // without a Developer ID certificate still runs. With a certificate, the
    // signing step that follows replaces it.
    resetAdHocDarwinSignature: process.platform === 'darwin',
  },

  mac: {
    artifactName,
    icon: `${resources}/build/icons/icon.icns`,
    category: 'public.app-category.utilities',
    target: ['zip', 'dmg', 'dir'],
    // Signing and notarization run when the release environment provides the
    // credentials (CSC_LINK / CSC_KEY_PASSWORD and APPLE_API_KEY,
    // APPLE_API_KEY_ID, APPLE_API_ISSUER). See README "Releases".
    hardenedRuntime: true,
    gatekeeperAssess: false,
    entitlements: `${resources}/build/entitlements.mac.plist`,
    entitlementsInherit: `${resources}/build/entitlements.mac.plist`,
    extendInfo: {
      // Required for camera access used by airgap (offline phone) signing —
      // scanning the signed transaction back from the phone.
      NSCameraUsageDescription:
        'Camera access is used to scan the signed transaction QR codes from your offline phone.',
    },
  },

  linux: {
    artifactName,
    icon: `${resources}/build/icons/icon-source.png`,
    category: 'Utilities',
    synopsis: description,
    target: ['AppImage', 'deb', 'pacman', 'freebsd', 'rpm'],
  },

  win: {
    artifactName,
    icon: `${resources}/build/icons/icon.ico`,
    target: ['zip', 'portable'],
  },
}
