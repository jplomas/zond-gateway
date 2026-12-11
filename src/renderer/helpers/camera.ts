// Queries the OS-level camera permission status via the main process so the
// QR scanner can show an actionable message when the camera is blocked, rather
// than a raw getUserMedia error. Returns 'unknown' outside Electron or on
// platforms where the status isn't available (e.g. Linux).

export type CameraAccessStatus =
  | 'not-determined'
  | 'granted'
  | 'denied'
  | 'restricted'
  | 'unknown'

export async function getCameraAccessStatus(): Promise<CameraAccessStatus> {
  try {
    const ipc = (window as { electron?: { ipcRenderer?: { invoke?: (channel: string) => Promise<unknown> } } })
      .electron?.ipcRenderer
    if (!ipc?.invoke) return 'unknown'
    const status = (await ipc.invoke('camera-access-status')) as CameraAccessStatus
    return status ?? 'unknown'
  } catch {
    return 'unknown'
  }
}
