import { useState } from 'react';
import { Upload,Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription } from '@/components/ui/dialog';
import { parseArchive } from '@/lib/archive-parser';
import { fromParsed,resumeEvidence } from '@/lib/vault-model';
import { useVault } from './context';
export function VaultImport({open,onOpenChange}:{open:boolean;onOpenChange:(open:boolean)=>void}){
  const v=useVault();const [busy,setBusy]=useState(false);const [status,setStatus]=useState('');
  async function importFile(file:File){if(!v.data)return;setBusy(true);setStatus('Reading on your device…');try{
    if(file.size>25*1024*1024)throw new Error('Files must be 25 MB or smaller.');const bytes=new Uint8Array(await file.arrayBuffer());const id=`archive-${crypto.randomUUID()}`;let records;
    if(/\.(pdf|txt|md)$/i.test(file.name)){let content='';if(/\.pdf$/i.test(file.name)){const pdfjs=await import('pdfjs-dist');const worker=await import('pdfjs-dist/build/pdf.worker.min.mjs?url');pdfjs.GlobalWorkerOptions.workerSrc=worker.default;const task=pdfjs.getDocument({data:bytes.slice()});const doc=await task.promise;try{for(let i=1;i<=doc.numPages;i++){const page=await doc.getPage(i);const text=await page.getTextContent();content+=text.items.flatMap(item=>'str' in item?[item.str]:[]).join(' ')+'\n';}}finally{await task.destroy();}}else content=new TextDecoder().decode(bytes);if(!content.trim())throw new Error('No readable text found. Scanned resumes need a text version.');records=[resumeEvidence(file.name,content)];}
    else{const parsed=parseArchive(bytes,file.name);if(parsed.errors.length)throw new Error('Some archive files could not be read. Correct them before importing; nothing was saved.');records=parsed.records.map(fromParsed);}
    setStatus('Encrypting and verifying saved data…');await v.saveFile(id,bytes);const next={...v.data,records:[...v.data.records,...records],archives:[...v.data.archives,{id,name:file.name,mime:file.type||'application/octet-stream',date:new Date().toISOString()}]};await v.save(next);toast.success(`${records.length} records saved encrypted`);onOpenChange(false);
  }catch(e){toast.error(e instanceof Error?e.message:'Import failed.');}finally{setBusy(false);setStatus('');}}
  return <Dialog open={open} onOpenChange={busy?()=>{}:onOpenChange}><DialogContent><DialogHeader><DialogTitle>Import to your encrypted vault</DialogTitle><DialogDescription>ZIP, CSV, JSON, PDF or text resume. Files are read and encrypted on your device before saving. Importing never invokes cloud AI.</DialogDescription></DialogHeader><label className="flex cursor-pointer flex-col items-center gap-4 rounded-md border border-dashed p-8"><Upload className="size-8 text-primary"/><span className="text-sm">Choose archive or past resume</span><input className="max-w-full text-xs" type="file" aria-label="Choose archive or resume" accept=".zip,.csv,.json,.pdf,.txt,.md" disabled={busy||v.saving} onChange={e=>{const file=e.target.files?.[0];if(file)void importFile(file);e.target.value='';}}/></label>{busy&&<p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin"/>{status}</p>}<Button variant="outline" disabled={busy} onClick={()=>onOpenChange(false)}>Close</Button></DialogContent></Dialog>;
}
