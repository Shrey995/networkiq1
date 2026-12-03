import { supabase } from '@/integrations/supabase/client';
import { openVaultBytes, sealVaultBytes, type VaultEnvelope } from './vault-crypto';
import { envelopeSchema, workspaceSchema, type VaultWorkspace } from './vault-model';

export async function readEncryptedRecord(id:string){
  const r=await supabase.from('vault_records').select('envelope,revision').eq('record_id',id).maybeSingle();
  if(r.error)throw new Error('Could not load encrypted data. Please retry.');
  return r.data?{envelope:envelopeSchema.parse(r.data.envelope),revision:r.data.revision}:null;
}
export async function saveEncryptedBytes(id:string,bytes:Uint8Array<ArrayBuffer>,key:CryptoKey,owner:string,revision:number){
  const envelope=await sealVaultBytes(bytes,key,owner,id);
  const r=await supabase.rpc('save_vault_record',{p_record_id:id,p_envelope:{...envelope},p_revision:revision});
  if(r.error)throw new Error(r.error.message.includes('another device')?'Vault changed on another device. Lock and unlock before saving.':'Encrypted save failed. Your current data is still on this device.');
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
