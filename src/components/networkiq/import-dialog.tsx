import { useState,useRef } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Upload,FileArchive,CheckCircle2,Loader2,ArrowUpRight,ShieldCheck,RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { registerImport,processImportBatch } from '@/lib/import.functions';
import { contentHash,ARCHIVE_LIMITS } from '@/lib/archive-parser';
import { useAuth } from './auth-context';

export function ImportDialog({open,onOpenChange}:{open:boolean;onOpenChange:(open:boolean)=>void}){
  const {user}=useAuth();const navigate=useNavigate();const queryClient=useQueryClient();const register=useServerFn(registerImport);const process=useServerFn(processImportBatch);
  const input=useRef<HTMLInputElement>(null);const [file,setFile]=useState<File|null>(null);const [busy,setBusy]=useState(false);const [progress,setProgress]=useState(0);const [message,setMessage]=useState('');const [error,setError]=useState('');
  async function upload(){if(!user){onOpenChange(false);await navigate({to:'/auth'});return;}if(!file)return;setBusy(true);setError('');setProgress(3);
    try{if(file.size>ARCHIVE_LIMITS.upload)throw new Error('Choose a file smaller than 25 MB.');if(!/\.(zip|csv|json)$/i.test(file.name))throw new Error('Choose a ZIP, CSV or JSON file.');const hash=await contentHash(new Uint8Array(await file.arrayBuffer()));const path=`${user.id}/${crypto.randomUUID()}/${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;setMessage('Uploading your private archive…');
      const uploaded=await supabase.storage.from('archives').upload(path,file,{contentType:file.type||'application/octet-stream'});if(uploaded.error)throw new Error(uploaded.error.message);setProgress(15);setMessage('Detecting available datasets…');
      const result=await register({data:{name:file.name,path,hash}});if(result.duplicate){await supabase.storage.from('archives').remove([path]);setMessage('This archive was already imported. Resume it from Settings if needed.');setProgress(100);}
      else {for(let run=0;run<700;run++){const batch=await process({data:{id:result.id,resume:false}});setProgress(Math.max(15,batch.progress));setMessage(batch.message);await queryClient.invalidateQueries({queryKey:['workspace']});if(batch.done){if(batch.phase!=='completed')throw new Error(batch.message);break;}if(run===699)throw new Error('Import paused at the batch limit. Resume it in Settings.');}}
      await queryClient.invalidateQueries();
    }catch(e){setError(e instanceof Error?e.message:'Import failed. Resume in Settings.');}finally{setBusy(false);}
  }
  return <Dialog open={open} onOpenChange={v=>{if(!busy)onOpenChange(v);}}><DialogContent className="sm:max-w-[520px]"><DialogHeader><DialogTitle>Bring your network to NetworkIQ</DialogTitle><DialogDescription>Your LinkedIn data archive stays in your private workspace.</DialogDescription></DialogHeader>
    <div className="flex items-start gap-3 rounded-md bg-secondary p-4 text-xs leading-relaxed"><FileArchive className="mt-0.5 size-5 shrink-0 text-primary"/><div>On LinkedIn, open <strong>Settings & Privacy → Data privacy → Get a copy of your data</strong>. Request your archive and download it when it’s ready.<a href="https://www.linkedin.com/mypreferences/d/download-my-data" target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-1 font-medium text-primary">Open LinkedIn data settings <ArrowUpRight className="size-3"/></a></div></div>
    <input ref={input} type="file" accept=".zip,.csv,.json" className="hidden" aria-label="LinkedIn archive" onChange={e=>{setFile(e.target.files?.[0]??null);setError('');setProgress(0);setMessage('');}}/>
    <Button variant="outline" className="h-40 w-full flex-col border-dashed whitespace-normal" disabled={busy} onClick={()=>input.current?.click()}><span className="icon-tile tone-blue"><Upload/></span><span>{file?file.name:'Choose your LinkedIn archive'}</span><span className="text-xs font-normal text-muted-foreground">ZIP, CSV or JSON · up to 25 MB</span></Button>
    {message&&<div className="space-y-2 text-xs"><div className="flex items-center gap-2">{progress===100?<CheckCircle2 className="size-4 text-success"/>:busy?<Loader2 className="size-4 animate-spin"/>:null}{message}</div><progress className="h-1.5 w-full accent-primary" max="100" value={progress}/></div>}
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-1 text-xs text-muted-foreground"><ShieldCheck className="size-3.5"/> Only you can access your data</span><Button disabled={busy||(!file&&!!user)} onClick={()=>void upload()}>{busy?<Loader2 className="animate-spin"/>:progress===100?<RotateCcw/>:<Upload/>}{!user?'Sign in to import':busy?'Processing…':'Import archive'}</Button></div>
  </DialogContent></Dialog>;
}