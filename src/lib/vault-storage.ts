import { supabase } from '@/integrations/supabase/client';
import { openVaultBytes, sealVaultBytes, type VaultEnvelope } from './vault-crypto';
import { z } from 'zod';
import { envelopeSchema, evidenceSchema, workspaceSchema, type Evidence, type VaultWorkspace } from './vault-model';

export async function readEncryptedRecord(id:string){
  const r=await supabase.from('vault_records').select('envelope,revision').eq('record_id',id).maybeSingle();
  if(r.error)throw new Error('Could not load encrypted data. Please retry.');
  return r.data?{envelope:envelopeSchema.parse(r.data.envelope),revision:r.data.revision}:null;
}
export async function saveEncryptedBytes(id:string,bytes:Uint8Array<ArrayBuffer>,key:CryptoKey,owner:string,revision:number){
  const envelope=await sealVaultBytes(bytes,key,owner,id);
  const r=await supabase.rpc('save_vault_record',{p_record_id:id,p_envelope:{...envelope},p_revision:revision});
  if(r.error)throw new Error(r.error.message.includes('another device')?'Vault changed on another device. Lock and unlock before saving.':r.error.message.includes('free trial')?'Start your free 7-day trial in Plans before importing or saving.':'Encrypted save failed. Your current data is still on this device.');
  const stored=await readEncryptedRecord(id);if(!stored)throw new Error('Encrypted save could not be verified.');
  const opened=await openVaultBytes(stored.envelope,key,owner,id);
  if(opened.length!==bytes.length||opened.some((b,i)=>b!==bytes[i]))throw new Error('Encrypted save verification failed.');
  return r.data;
}
export async function saveWorkspace(workspace:VaultWorkspace,key:CryptoKey,owner:string,revision:number){
  return saveEncryptedBytes('workspace',new TextEncoder().encode(JSON.stringify(workspaceSchema.parse(workspace))),key,owner,revision);
}
export async function openWorkspace(envelope:VaultEnvelope,key:CryptoKey,owner:string){return workspaceSchema.parse(JSON.parse(new TextDecoder().decode(await openVaultBytes(envelope,key,owner,'workspace'))));}
export async function initializeWorkspace(workspace:VaultWorkspace,key:CryptoKey,owner:string,salt:string){
  const bytes=new TextEncoder().encode(JSON.stringify(workspaceSchema.parse(workspace)));
  const envelope=await sealVaultBytes(bytes,key,owner,'workspace');
  const r=await supabase.rpc('initialize_encrypted_vault',{p_salt:salt,p_envelope:{...envelope}});
  if(r.error)throw new Error('Could not create your vault. Refresh to check whether creation completed before retrying.');
  const stored=await readEncryptedRecord('workspace');
  if(!stored)throw new Error('Vault creation could not be verified. Refresh before trying again.');
  await openWorkspace(stored.envelope,key,owner);
  return stored.revision;
}

/** Large payloads are split so no single encrypted request is too big to save. */
const CHUNK_BYTES=900_000;
export function chunkRecords(records:Evidence[],limit=CHUNK_BYTES){
  const chunks:Evidence[][]=[];let current:Evidence[]=[];let size=2;
  for(const r of records){const n=new TextEncoder().encode(JSON.stringify(r)).length+1;if(current.length&&size+n>limit){chunks.push(current);current=[];size=2;}current.push(r);size+=n;}
  if(current.length)chunks.push(current);return chunks;
}
export async function saveRecordSets(records:Evidence[],key:CryptoKey,owner:string,onProgress?:(done:number,total:number)=>void){
  const chunks=chunkRecords(records);const ids:string[]=[];
  for(const [i,chunk]of chunks.entries()){onProgress?.(i,chunks.length);const id=`records-${crypto.randomUUID()}`;await saveEncryptedBytes(id,new TextEncoder().encode(JSON.stringify(chunk)),key,owner,0);ids.push(id);}
  return ids;
}
export async function loadRecordSets(ids:string[],key:CryptoKey,owner:string,onProgress?:(done:number,total:number)=>void){
  const results:Evidence[][]=new Array(ids.length);let next=0;let done=0;onProgress?.(0,ids.length);
  async function worker(){while(next<ids.length){const i=next++;const id=ids[i]!;const stored=await readEncryptedRecord(id);if(!stored)throw new Error('Part of your encrypted records is missing.');results[i]=z.array(evidenceSchema).parse(JSON.parse(new TextDecoder().decode(await openVaultBytes(stored.envelope,key,owner,id))));onProgress?.(++done,ids.length);}}
  await Promise.all(Array.from({length:Math.min(6,ids.length)},worker));
  return results.flat();
}
export async function saveArchiveParts(id:string,bytes:Uint8Array<ArrayBuffer>,key:CryptoKey,owner:string){
  let parts=0;for(let i=0;i<bytes.length||parts===0;i+=CHUNK_BYTES){await saveEncryptedBytes(parts?`${id}-${parts}`:id,bytes.slice(i,i+CHUNK_BYTES),key,owner,0);parts++;}
  return parts;
}
/** Stores only records not already in a saved set, then saves the small workspace index. */
export async function persistWorkspace(next:VaultWorkspace,known:Set<string>,key:CryptoKey,owner:string,revision:number){
  const fresh=next.records.filter(r=>!known.has(r.id));
  const recordSets=fresh.length?[...next.recordSets,...await saveRecordSets(fresh,key,owner)]:next.recordSets;
  const rev=await saveWorkspace({...next,records:[],recordSets},key,owner,revision);
  for(const r of fresh)known.add(r.id);
  return {revision:rev,workspace:{...next,recordSets}};
}
