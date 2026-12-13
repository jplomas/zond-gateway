/**
 * QRL v2.0 RC1 Testnet: the default network.
 * Chain ID from testnet/rc1/genesis.json; the endpoint is the public RPC node.
 */
export const TESTNET = Object.freeze({
  name: 'QRL v2.0 RC1 Testnet',
  endpoint: 'https://rc1-rpc.qrl.dev:8545',
  chainId: '0x7e7e', // 32382
})
export function normalizeChainId(value: unknown) {
  if (typeof value !== 'string' || value.length > 80) throw Error('Enter a Chain ID in decimal or hexadecimal.');
  const text = value.trim();
  if (!/^(?:[0-9]+|0x[0-9a-fA-F]+)$/.test(text)) throw Error('Enter a whole decimal number or hexadecimal starting with 0x.');
  const id = BigInt(text);
  if (id < 1n || id > 0xffffffffffffffffn) throw Error('Chain ID must be between 1 and 2^64 - 1.');
  return `0x${id.toString(16)}`;
}
export function validateCustomNetwork(endpoint: unknown, chainId: unknown) {
  if (typeof endpoint !== 'string' || !endpoint.trim()) throw Error('Enter an RPC endpoint.');
  // The main process refuses longer URLs; refuse them here too so the two never disagree.
  if (endpoint.length > 2048) throw Error('The RPC URL is too long.');
  let url;
  try { url = new URL(endpoint.trim()); } catch { throw Error('Enter a valid HTTP or HTTPS RPC URL.'); }
  if (!['https:', 'http:'].includes(url.protocol) || !url.hostname || url.username || url.password || url.hash)
    throw Error('Use an HTTP or HTTPS RPC URL without embedded credentials or a fragment.');
  return { endpoint: endpoint.trim().replace(/\/+$/, ''), chainId: normalizeChainId(chainId) };
}
export function validateRpcChainId(value: unknown, expected?: string) {
  if (typeof value !== 'string' || !/^0x[0-9a-fA-F]+$/.test(value)) throw Error('RPC returned an invalid Chain ID.');
  const actual = normalizeChainId(value);
  if (expected !== undefined && actual !== normalizeChainId(expected))
    throw Error(`RPC reports Chain ID ${actual}, but this network is configured for ${normalizeChainId(expected)}.`);
  return actual;
}
