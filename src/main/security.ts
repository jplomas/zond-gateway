import type { IpcMainInvokeEvent, Session, WebContents } from 'electron'
import { app, ipcMain, systemPreferences } from 'electron'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CSP_DEV, CSP_HEADER } from 'shared/csp'

// Development behaviour is available only from an unpackaged checkout. A
// packaged application ignores NODE_ENV.
export const isDev = !app.isPackaged && process.env.NODE_ENV === 'development'

export const DEV_URL = 'http://localhost:5173'
export const APP_ENTRY = join(__dirname, '../renderer/index.html')

/** True only for the application's own page. */
export function isAppUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    if (isDev) return parsed.origin === DEV_URL
    return parsed.protocol === 'file:' && resolve(fileURLToPath(parsed)) === resolve(APP_ENTRY)
  } catch {
    return false
  }
}

/** The caller is the top frame of a window showing the application's page. */
export function isTrustedSender(event: IpcMainInvokeEvent): boolean {
  const frame = event.senderFrame
  return Boolean(frame) && frame === event.sender.mainFrame && isAppUrl(frame?.url ?? '')
}

/** Registers a handler that refuses every caller but the application's page. */
export function handle<Args extends unknown[], Result>(
  channel: string,
  handler: (...args: Args) => Result | Promise<Result>
): void {
  ipcMain.handle(channel, (event, ...args) => {
    if (!isTrustedSender(event)) throw new Error(`${channel}: caller is not the application`)
    return handler(...(args as Args))
  })
}

const GRANTED = new Set(['media', 'clipboard-sanitized-write'])

export function hardenSession(ses: Session): void {
  ses.webRequest.onHeadersReceived((details, callback) => {
    const policy = isDev ? CSP_DEV : CSP_HEADER
    // Only the bundled key derivation worker needs WebAssembly.
    const worker = /\/argon\.worker(?:-[\w-]+\.js|\.ts)$/.test(new URL(details.url).pathname)
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [worker ? policy.replace("script-src 'self'", "script-src 'self' 'wasm-unsafe-eval'") : policy],
      },
    })
  })

  // The application needs the camera (to scan QR codes) and clipboard writes
  // (copy buttons). Nothing else is granted, and nothing to any other page.
  ses.setPermissionRequestHandler(async (webContents, permission, callback, details) => {
    if (!GRANTED.has(permission) || !isAppUrl(webContents?.getURL() ?? '')) return callback(false)
    if (permission === 'media') {
      const types = (details as { mediaTypes?: string[] }).mediaTypes ?? []
      if (types.some(type => type !== 'video')) return callback(false)
      if (process.platform === 'darwin') {
        try {
          await systemPreferences.askForMediaAccess('camera')
        } catch {
          // The scanner reports the underlying failure and offers a retry.
        }
      }
    }
    callback(true)
  })
  ses.setPermissionCheckHandler((webContents, permission) =>
    GRANTED.has(permission) && isAppUrl(webContents?.getURL() ?? '')
  )
}

/** The window shows the application's page and nothing else, ever. */
export function hardenWebContents(contents: WebContents): void {
  const block = (event: { preventDefault(): void }, url: string) => {
    if (!isAppUrl(url)) event.preventDefault()
  }
  contents.on('will-navigate', block)
  contents.on('will-redirect', block)
  contents.on('will-frame-navigate', event => {
    if (!isAppUrl(event.url)) event.preventDefault()
  })
  contents.on('will-attach-webview', event => event.preventDefault())
  contents.setWindowOpenHandler(() => ({ action: 'deny' }))
}
