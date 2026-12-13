import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import vm from 'node:vm'
import ts from 'typescript'
import {ref,computed} from 'vue'
import {TESTNET,normalizeChainId,validateCustomNetwork,validateRpcChainId} from '../src/renderer/helpers/network-config.ts'
const endpoint='https://rpc.example.invalid'
test('Chain IDs preserve all uint64 bits and normalize decimal/hex input',()=>{
  assert.equal(normalizeChainId('18446744073709551615'),'0xffffffffffffffff')
  assert.equal(normalizeChainId(' 0xAB '),'0xab')
  assert.equal(normalizeChainId('171'),'0xab')
  for(const value of ['', '0','-1','1.1','1e3','0x','18446744073709551616']) assert.throws(()=>normalizeChainId(value))
})
test('custom networks require a valid RPC URL and matching RPC Chain ID',()=>{
  assert.equal(validateCustomNetwork(endpoint,'171').chainId,'0xab')
  for(const url of ['', 'ftp://example.invalid', 'not a URL','https://user:pass@example.invalid','https://example.invalid/#fragment']) assert.throws(()=>validateCustomNetwork(url,'1'))
  assert.throws(()=>validateCustomNetwork(endpoint,''))
  assert.equal(validateRpcChainId('0xffffffffffffffff','18446744073709551615'),'0xffffffffffffffff')
  assert.throws(()=>validateRpcChainId('0x2','1'),/reports Chain ID/)
  assert.throws(()=>validateRpcChainId('garbage','1'))
})
async function store(saved) {
  const source=await fs.readFile(new URL('../src/renderer/stores/network.ts',import.meta.url),'utf8')
  const script=source.replace(/^import .*\n/gm,'').replace('export type NetworkType','type NetworkType').replace('export const useNetworkStore','const useNetworkStore')
  const js=ts.transpileModule(script,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText
  let value=saved ? JSON.stringify(saved):null,fail=false
  const sent=[]
  const storage={getItem:()=>value,setItem:(_key,next)=>{if(fail)throw Error('quota');value=next}}
  const use=vm.runInNewContext(js+'\n;useNetworkStore',{ref,computed,TESTNET,validateCustomNetwork,localStorage:storage,window:{zond:{setRpcEndpoint:url=>{sent.push(url);return Promise.resolve(true)}}},defineStore:(_name,setup)=>setup})
  return {store:use(),saved:()=>JSON.parse(value),fail:()=>{fail=true},sent}
}
test('the Testnet preset is the RC1 testnet',()=>{
  assert.deepEqual({...TESTNET},{name:'QRL v2.0 RC1 Testnet',endpoint:'https://rc1-rpc.qrl.dev:8545',chainId:'0x7e7e'})
  assert.equal(BigInt(TESTNET.chainId),32382n)
  assert.deepEqual(validateCustomNetwork(TESTNET.endpoint,TESTNET.chainId),{endpoint:TESTNET.endpoint,chainId:TESTNET.chainId})
  assert.throws(()=>{TESTNET.endpoint='http://other.invalid'})
})
test('a new installation, and an old Testnet selection, start on Testnet',async()=>{
  for(const saved of [null,{type:'testnet',endpoint},{type:'testnet'},{},'garbage']) {
    const {store:s,sent}=await store(saved)
    assert.equal(s.networkType.value,'testnet');assert.equal(s.configured.value,true)
    assert.equal(s.getApiUrl(),TESTNET.endpoint);assert.equal(s.chainId.value,TESTNET.chainId)
    assert.equal(sent.at(-1),TESTNET.endpoint)
  }
})
test('a saved custom or Mainnet choice never silently becomes Testnet',async()=>{
  const custom=await store({type:'custom',endpoint,chainId:'171'})
  assert.equal(custom.store.networkType.value,'custom');assert.equal(custom.store.getApiUrl(),endpoint);assert.equal(custom.store.chainId.value,'0xab')
  for(const saved of [{type:'custom',endpoint},{type:'custom'},{type:'mainnet',endpoint,chainId:'1'}]) {
    const {store:s,sent}=await store(saved)
    assert.equal(s.networkType.value,'custom');assert.equal(s.getApiUrl(),'');assert.equal(s.configured.value,false)
    assert.equal(sent.at(-1),'')
  }
  assert.throws(()=>custom.store.setNetworkType('mainnet'),/not available/);assert.throws(()=>custom.store.setNetworkType('other'))
  assert.equal(custom.store.networkType.value,'custom')
})
test('switching between Testnet and custom keeps the saved custom network',async()=>{
  const f=await store({type:'custom',endpoint,chainId:'171'})
  f.store.setNetworkType('testnet')
  assert.equal(f.store.getApiUrl(),TESTNET.endpoint);assert.equal(f.store.chainId.value,'0x7e7e');assert.equal(f.sent.at(-1),TESTNET.endpoint)
  assert.deepEqual([f.saved().type,f.saved().endpoint,f.saved().chainId],['testnet',endpoint,'0xab'])
  const reloaded=await store(f.saved())
  assert.equal(reloaded.store.networkType.value,'testnet');assert.equal(reloaded.store.customEndpoint.value,endpoint)
  reloaded.store.setNetworkType('custom')
  assert.equal(reloaded.store.getApiUrl(),endpoint);assert.equal(reloaded.store.chainId.value,'0xab');assert.equal(reloaded.sent.at(-1),endpoint)
  reloaded.fail();assert.throws(()=>reloaded.store.setNetworkType('testnet'));assert.equal(reloaded.store.networkType.value,'custom')
})
test('legacy custom endpoint needs a Chain ID; saving persists both and reload normalizes',async()=>{
  const f=await store({type:'custom',endpoint})
  assert.equal(f.store.customEndpoint.value,endpoint);assert.equal(f.store.getApiUrl(),'')
  f.store.setCustomNetwork(endpoint,'18446744073709551615')
  assert.equal(f.store.getApiUrl(),endpoint);assert.equal(f.saved().chainId,'0xffffffffffffffff')
  const restored=await store({type:'custom',endpoint:endpoint+'/',chainId:'171'})
  assert.equal(restored.store.customChainId.value,'0xab');assert.equal(restored.store.getApiUrl(),endpoint)
  restored.fail();assert.throws(()=>restored.store.setCustomNetwork('https://other.invalid','2'))
  assert.equal(restored.store.customChainId.value,'0xab');assert.equal(restored.store.getApiUrl(),endpoint)
  f.store.resetNetworkSettings();assert.equal(f.store.getApiUrl(),TESTNET.endpoint);assert.equal(f.saved().chainId,'');assert.equal(f.saved().type,'testnet')
})
