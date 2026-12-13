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
    const status = (await window.zond?.cameraAccessStatus()) as CameraAccessStatus | undefined
    return status ?? 'unknown'
  } catch {
    return 'unknown'
  }
}
