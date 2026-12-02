import { supabase } from '@/integrations/supabase/client';
import { type VaultWorkspace, evidenceSchema } from './vault-model';
import { readEncryptedRecord, saveEncryptedBytes } from './vault-storage';
import type { Json } from '@/integrations/supabase/types';

const tables=['imports','connections','documents','document_chunks','entity_relationships','import_files','processing_jobs','collections','collection_items','career_goals','conversations','chat_messages'] as const;
export async function hasLegacyData(){
  for(const table of ['imports','documents','conversations','collections','career_goals'] as const){const r=await supabase.from(table).select('id',{count:'exact',head:true});if(r.error)throw new Error('Could not check legacy data.');if(r.count)return true;}
  return false;
}
const str=(row:Record<string,unknown>,key:string)=>typeof row[key]==='string'?row[key]:'';
export async function copyLegacyToVault(current:VaultWorkspace,key:CryptoKey,owner:string,onProgress:(text:string)=>void):Promise<VaultWorkspace>{
  const legacy:Record<string,Record<string,unknown>[]>={};
  for(const table of tables){onProgress(`Encrypting ${table.replaceAll('_',' ')}…`);const rows:Record<string,unknown>[]=[];for(let offset=0;;offset+=500){const r=await supabase.from(table).select('*').order('id').range(offset,offset+499);if(r.error)throw new Error('Could not read all legacy records. Nothing was erased.');rows.push(...r.data);if(r.data.length<500)break;}legacy[table]=rows;}
  const profiles=await supabase.from('profiles').select('*').eq('id',owner);if(profiles.error)throw new Error('Could not preserve legacy profile.');legacy['profiles']=profiles.data;
  const records=[...current.records];const known=new Set(records.map(r=>r.id));
  for(const row of [...legacy['documents']??[],...legacy['connections']??[]]){const id=str(row,'id');if(known.has(id))continue;const isPerson=!('kind' in row);records.push(evidenceSchema.parse({id,kind:isPerson?'connections':str(row,'kind'),title:str(row,'title')||str(row,'name'),content:str(row,'content')||[str(row,'name'),str(row,'company'),str(row,'role'),str(row,'headline')].join('\n'),person:str(row,'person')||str(row,'name'),company:str(row,'company'),role:str(row,'role'),date:str(row,'occurred_at')||str(row,'connected_at')||null,topics:Array.isArray(row['topics'])?row['topics']:[],file:str(row,'source_file'),url:str(row,'url')}));known.add(id);}
  const chats=[...current.chats];for(const row of legacy['conversations']??[]){if(chats.some(c=>c.id===row['id']))continue;chats.push({id:str(row,'id'),title:str(row,'title'),date:str(row,'created_at'),messages:(legacy['chat_messages']??[]).filter(m=>m['conversation_id']===row['id']).sort((a,b)=>str(a,'created_at').localeCompare(str(b,'created_at'))).map(m=>({id:str(m,'id'),role:m['role']==='assistant'?'assistant':'user',content:str(m,'content'),sources:Array.isArray(m['sources'])?m['sources'].flatMap((s:Json)=>{if(!s||typeof s!=='object'||Array.isArray(s))return [];return [{id:typeof s['id']==='string'?s['id']:'',title:typeof s['title']==='string'?s['title']:'',type:typeof s['type']==='string'?s['type']:'',file:typeof s['file']==='string'?s['file']:''}];}):[]}))});}
  const collections=[...current.collections];for(const row of legacy['collections']??[]){if(collections.some(c=>c.id===row['id']))continue;collections.push({id:str(row,'id'),name:str(row,'name'),description:str(row,'description'),items:(legacy['collection_items']??[]).filter(i=>i['collection_id']===row['id']).map(i=>str(i,'document_id'))});}
  const archives=[...current.archives];
  for(const row of legacy['imports']??[]){const id=`archive-${str(row,'id')}`;if(archives.some(a=>a.id===id))continue;onProgress('Encrypting original archive files…');const original=await supabase.storage.from('archives').download(str(row,'storage_path'));if(original.error||!original.data)throw new Error('An original archive could not be copied. No legacy records were erased.');const existing=await readEncryptedRecord(id);await saveEncryptedBytes(id,new Uint8Array(await original.data.arrayBuffer()),key,owner,existing?.revision??0);archives.push({id,name:str(row,'name'),mime:original.data.type||'application/octet-stream',date:str(row,'created_at')});}
  return {...current,records,chats,collections,archives,legacy:{...current.legacy,...legacy}};
}
export async function retireLegacy(workspace:VaultWorkspace){
  const imports=workspace.legacy['imports'];if(Array.isArray(imports))for(const row of imports){if(!row||typeof row!=='object'||!('storage_path' in row)||typeof row.storage_path!=='string')continue;const r=await supabase.storage.from('archives').remove([row.storage_path]);if(r.error)throw new Error('Encrypted copy is saved, but an original file could not be deleted. Retry migration.');}
  const r=await supabase.rpc('retire_legacy_workspace');if(r.error)throw new Error('Encrypted copy is saved, but legacy cleanup failed. Retry migration.');
}
