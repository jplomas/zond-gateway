declare module 'aes-js' {
  export class Counter {
    constructor(iv: Uint8Array | number)
  }
  interface Ctr {
    encrypt(plaintext: Uint8Array): Uint8Array
    decrypt(ciphertext: Uint8Array): Uint8Array
  }
  const aesjs: {
    Counter: typeof Counter
    ModeOfOperation: { ctr: new (key: Uint8Array, counter: Counter) => Ctr }
  }
  export default aesjs
}
