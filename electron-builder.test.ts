import base from './electron-builder'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

// Local test packages only. They share the release build's app ID and data location.
const artifactName = 'zond-gateway-test-v${version}-${os}-${arch}.${ext}'
export default {
  ...base,
  publish: null,
  directories: { app: 'dist/test-app', output: 'dist/test-builds' },
  npmRebuild: false,
  // The fuses are flipped after the ad-hoc signature below is applied, which
  // would invalidate it; have the fuse step re-apply an ad-hoc signature.
  electronFuses: { ...base.electronFuses, resetAdHocDarwinSignature: true },
  afterPack: async (context: any) => {
    if (context.electronPlatformName === 'darwin') {
      // Local ad-hoc signature only; no keychain certificate or notarization.
      execFileSync('/usr/bin/codesign', ['--force', '--deep', '--sign', '-',
        join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`)],
        { stdio: 'inherit' })
    }
  },
  mac: {
    ...base.mac,
    artifactName,
    identity: null,
    notarize: false,
    target: ['zip', 'dmg'],
  },
  win: {
    ...base.win,
    artifactName,
    signAndEditExecutable: false,
    target: ['zip'],
  },
  linux: {
    ...base.linux,
    artifactName,
    target: ['tar.gz'],
  },
}
