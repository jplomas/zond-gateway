declare module 'qrcode' {
  interface QRCodeOptions {
    type?: 'svg' | 'png' | 'terminal'
    margin?: number
    width?: number
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H'
    color?: {
      dark?: string
      light?: string
    }
  }

  function generateSvgString(
    text: string,
    options?: QRCodeOptions
  ): Promise<string>
  function toDataURL(text: string, options?: QRCodeOptions): Promise<string>
  function toBuffer(text: string, options?: QRCodeOptions): Promise<Buffer>
  function toFile(
    path: string,
    text: string,
    options?: QRCodeOptions
  ): Promise<void>

  export default {
    toString: generateSvgString,
    toDataURL,
    toBuffer,
    toFile,
  }
}
