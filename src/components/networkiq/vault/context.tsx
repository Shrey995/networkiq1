import { createContext,useContext,useEffect,useRef,useState,type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '../auth-context';
import { createVaultSalt,deriveVaultKey,openVaultBytes } from '@/lib/vault-crypto';
import { emptyVault,type VaultWorkspace } from '@/lib/vault-model';
import { openWorkspace,readEncryptedRecord,saveWorkspace,saveEncryptedBytes,downloadBytes } from '@/lib/vault-storage';
import { copyLegacyToVault,hasLegacyData,retireLegacy } from '@/lib/vault-migration';

type Settings={salt:string;cloud_ai_enabled:boolean};
type VaultContextValue={data:VaultWorkspace|null;settings:Settings|null;loading:boolean;saving:boolean;error:string;legacy:boolean;progress:string;unlock:(password:string,create:boolean)=>Promise<void>;lock:()=>void;save:(data:VaultWorkspace)=>Promise<void>;saveFile:(id:string,bytes:Uint8Array<ArrayBuffer>)=>Promise<void>;downloadFile:(id:string,name:string,mime:string)=>Promise<void>;migrate:()=>Promise<void>;setCloud:(enabled:boolean)=>Promise<void>};
const VaultContext=createContext<VaultContextValue|null>(null);
export function VaultProvider({children}:{children:ReactNode}){
  const {user}=useAuth();const [settings,setSettings]=useState<Settings|null>(null);const [data,setData]=useState<VaultWorkspace|null>(null);const [loading,setLoading]=useState(false);const [saving,setSaving]=useState(false);const [error,setError]=useState('');const [legacy,setLegacy]=useState(false);const [progress,setProgress]=useState('');
  const key=useRef<CryptoKey|null>(null);const revision=useRef(0);const working=useRef(false);const epoch=useRef(0);
  function lock(){epoch.current++;key.current=null;setData(null);setError('');setProgress('');}
  useEffect(()=>{lock();setSettings(null);if(!user)return;let alive=true;setLoading(true);void Promise.all([supabase.from('vault_settings').select('salt,cloud_ai_enabled').eq('user_id',user.id).maybeSingle(),hasLegacyData()]).then(([r,l])=>{if(!alive)return;if(r.error)throw new Error('Could not load your vault settings.');setSettings(r.data);setLegacy(l);}).catch(()=>{if(alive)setError('Could not load your vault. Retry by refreshing.');}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[user?.id]);
  useEffect(()=>{if(!data)return;let timer:ReturnType<typeof setTimeout>;const reset=()=>{clearTimeout(timer);timer=setTimeout(lock,10*60*1000);};reset();for(const event of ['pointerdown','keydown'])window.addEventListener(event,reset);return()=>{clearTimeout(timer);for(const event of ['pointerdown','keydown'])window.removeEventListener(event,reset);};},[!!data]);
  async function unlock(password:string,create:boolean){if(!user||working.current)return;working.current=true;setLoading(true);setError('');const generation=epoch.current;try{
    let config=settings;if(create){if(config)throw new Error('A vault already exists. Unlock it instead.');if(password.length<12)throw new Error('Choose a passphrase with at least 12 characters.');const salt=createVaultSalt();const r=await supabase.from('vault_settings').insert({user_id:user.id,salt}).select('salt,cloud_ai_enabled').single();if(r.error)throw new Error('Could not create vault settings. Refresh and try again.');config=r.data;setSettings(config);}
    if(!config)throw new Error('Create your vault first.');const derived=await deriveVaultKey(password,config.salt);const stored=await readEncryptedRecord('workspace');let opened:VaultWorkspace;
    if(stored){opened=await openWorkspace(stored.envelope,derived,user.id);revision.current=stored.revision;}else{opened=emptyVault();revision.current=await saveWorkspace(opened,derived,user.id,0);}
    if(generation!==epoch.current)return;key.current=derived;setData(opened);
  }catch(e){setError(e instanceof Error?e.message:'Could not unlock vault.');throw e;}finally{setLoading(false);working.current=false;}}
  async function save(next:VaultWorkspace){if(!user||!key.current)throw new Error('Unlock your vault first.');if(working.current)throw new Error('Please wait for the current encrypted save.');working.current=true;setSaving(true);const generation=epoch.current;try{revision.current=await saveWorkspace(next,key.current,user.id,revision.current);if(generation===epoch.current)setData(next);}finally{working.current=false;setSaving(false);}}
  async function saveFile(id:string,bytes:Uint8Array<ArrayBuffer>){if(!user||!key.current)throw new Error('Unlock your vault first.');await saveEncryptedBytes(id,bytes,key.current,user.id,0);}
  async function downloadFile(id:string,name:string,mime:string){if(!user||!key.current)throw new Error('Unlock your vault first.');const record=await readEncryptedRecord(id);if(!record)throw new Error('Encrypted file not found.');downloadBytes(name,await openVaultBytes(record.envelope,key.current,user.id,id),mime);}
  async function migrate(){if(!user||!key.current||!data||working.current)return;setSaving(true);working.current=true;try{const next=await copyLegacyToVault(data,key.current,user.id,setProgress);revision.current=await saveWorkspace(next,key.current,user.id,revision.current);setData(next);setProgress('Removing verified legacy copies…');await retireLegacy(next);const complete={...next,legacyMigrated:true};revision.current=await saveWorkspace(complete,key.current,user.id,revision.current);setData(complete);setLegacy(false);setProgress('Migration complete. Active legacy copies removed.');}catch(e){setError(e instanceof Error?e.message:'Migration failed.');throw e;}finally{setSaving(false);working.current=false;}}
  async function setCloud(enabled:boolean){if(!user)return;const r=await supabase.from('vault_settings').update({cloud_ai_enabled:enabled}).eq('user_id',user.id);if(r.error)throw new Error('Could not save AI consent.');setSettings(s=>s?{...s,cloud_ai_enabled:enabled}:null);}
  return <VaultContext.Provider value={{data,settings,loading,saving,error,legacy,progress,unlock,lock,save,saveFile,downloadFile,migrate,setCloud}}>{children}</VaultContext.Provider>;
}
export function useVault(){const value=useContext(VaultContext);if(!value)throw new Error('Vault provider missing.');return value;}
