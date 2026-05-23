declare module 'aes-js' {
  export class Counter {
    constructor(iv: Uint8Array | number)
  }
  namespace ModeOfOperation {
    class ctr {
      constructor(key: Uint8Array, counter: Counter)
      encrypt(plaintext: Uint8Array): Uint8Array
      decrypt(ciphertext: Uint8Array): Uint8Array
    }
  }
  const aesjs: { Counter: typeof Counter; ModeOfOperation: typeof ModeOfOperation }
  export default aesjs
}
