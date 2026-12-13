// Content-Security-Policy for the renderer. The page talks to the network only
// through the main process, so nothing but its own files is ever allowed.
// Delivered twice: as a <meta> element in the built index.html, and as a
// response header from the main process.
const BASE = [
  "default-src 'self'",
  "script-src 'self'",
  // Vue binds element styles at runtime.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' data: blob:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "child-src 'none'",
  "frame-src 'none'",
  "object-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
]

/** For the <meta> element (frame-ancestors is not allowed there). */
export const CSP_META = BASE.join('; ')

/** For the response header. */
export const CSP_HEADER = [...BASE, "frame-ancestors 'none'"].join('; ')

/** Development server only: Vite's client needs its websocket. */
export const CSP_DEV = [
  ...BASE.filter(d => !d.startsWith('connect-src')),
  "connect-src 'self' ws://localhost:5173",
  "frame-ancestors 'none'",
].join('; ')
