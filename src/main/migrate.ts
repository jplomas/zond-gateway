import { app } from 'electron'
import { existsSync, readlinkSync, renameSync, rmdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'

// The application was called Zond Wallet (package name `zond-wallet`) before
// it became Zond Gateway. Its data folder is named after the package, so the
// first run under the new name carries the old folder over. Must run before
// the single-instance lock and before anything reads the data folder.
const LEGACY_NAME = 'zond-wallet'

// Chromium's lock is a symlink to "<host>-<pid>". It is left behind when the
// owner is killed, so only a lock whose process still exists counts.
function lockedByRunningApp(dir: string): boolean {
  try {
    const pid = Number(readlinkSync(join(dir, 'SingletonLock')).split('-').pop())
    if (!Number.isInteger(pid) || pid <= 0) return false
    process.kill(pid, 0)
    return true
  } catch (err) {
    // EPERM: the process exists but belongs to someone else.
    return (err as NodeJS.ErrnoException).code === 'EPERM'
  }
}

export function migrateLegacyUserData(): void {
  const current = app.getPath('userData')
  const legacy = join(dirname(current), LEGACY_NAME)
  if (legacy === current || !existsSync(legacy)) return
  // Already used under the new name: leave both folders alone.
  if (existsSync(join(current, 'Local Storage'))) return

  // An old build still running owns its folder. Share it for this run, so the
  // single-instance lock refuses the second copy instead of splitting the data.
  if (lockedByRunningApp(legacy)) {
    app.setPath('userData', legacy)
    return
  }

  try {
    if (existsSync(current)) rmdirSync(current) // only succeeds if empty
    renameSync(legacy, current)
    for (const stale of ['SingletonLock', 'SingletonCookie', 'SingletonSocket']) {
      rmSync(join(current, stale), { force: true })
    }
    // The Touch ID credential is sealed with a keychain key named after the
    // application, so the renamed application cannot open it. Drop it; Touch
    // ID unlock is simply offered again in Settings.
    rmSync(join(current, 'zond-biometric.enc'), { force: true })
  } catch (err) {
    console.error('Could not move the Zond Wallet data folder; using it in place:', err)
    app.setPath('userData', legacy)
  }
}
