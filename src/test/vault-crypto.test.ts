import { webcrypto } from 'node:crypto';
import { beforeAll,describe,expect,it,vi } from 'vitest';
import { createVaultSalt,deriveVaultKey,sealVaultBytes,openVaultBytes } from '@/lib/vault-crypto';
let key:CryptoKey;
beforeAll(async()=>{vi.stubGlobal('crypto',webcrypto);key=await deriveVaultKey('this is a private passphrase',createVaultSalt());});
describe('developer-unreadable saved data',()=>{
  it('encrypts archive, chat and collection text rather than storing readable values',async()=>{const secret='Private chat: confidential client launch; collection: investor research';const bytes=new TextEncoder().encode(secret);const sealed=await sealVaultBytes(bytes,key,'owner-a','workspace');expect(JSON.stringify(sealed)).not.toContain('confidential client launch');expect(new TextDecoder().decode(await openVaultBytes(sealed,key,'owner-a','workspace'))).toBe(secret);expect(sealed.algorithm).toBe('AES-256-GCM');});
  it('keeps derived keys non-exportable',()=>{expect(key.extractable).toBe(false);});
  it('rejects a different owner',async()=>{const sealed=await sealVaultBytes(new TextEncoder().encode('private'),key,'owner-a','workspace');await expect(openVaultBytes(sealed,key,'owner-b','workspace')).rejects.toThrow('Cannot unlock');});
  it('rejects a substituted record',async()=>{const sealed=await sealVaultBytes(new TextEncoder().encode('private'),key,'owner-a','workspace');await expect(openVaultBytes(sealed,key,'owner-a','different-record')).rejects.toThrow('Cannot unlock');});
  it('rejects a wrong passphrase',async()=>{const salt=createVaultSalt();const first=await deriveVaultKey('first secure passphrase',salt);const second=await deriveVaultKey('different secure passphrase',salt);const sealed=await sealVaultBytes(new TextEncoder().encode('private'),first,'owner-a','workspace');await expect(openVaultBytes(sealed,second,'owner-a','workspace')).rejects.toThrow('Cannot unlock');});
  it('rejects ciphertext tampering',async()=>{const sealed=await sealVaultBytes(new TextEncoder().encode('private'),key,'owner-a','workspace');const first=sealed.ciphertext.startsWith('A')?'B':'A';await expect(openVaultBytes({...sealed,ciphertext:first+sealed.ciphertext.slice(1)},key,'owner-a','workspace')).rejects.toThrow('Cannot unlock');});
  it('uses a different nonce for repeated saves',async()=>{const bytes=new TextEncoder().encode('private');const a=await sealVaultBytes(bytes,key,'owner-a','workspace');const b=await sealVaultBytes(bytes,key,'owner-a','workspace');expect(a.iv).not.toBe(b.iv);expect(a.ciphertext).not.toBe(b.ciphertext);});
});
import { chunkRecords } from '@/lib/vault-storage';
describe('large imports',()=>{it('splits records into save-sized parts without losing any',()=>{const recs=Array.from({length:50},(_,i)=>({id:String(i),kind:'messages',title:'t',content:'x'.repeat(1000),person:'',company:'',role:'',date:null,topics:[],file:'f',url:''}));const chunks=chunkRecords(recs,10_000);expect(chunks.length).toBeGreaterThan(1);expect(chunks.flat().map(r=>r.id)).toEqual(recs.map(r=>r.id));for(const c of chunks)expect(JSON.stringify(c).length).toBeLessThanOrEqual(10_000);});});
