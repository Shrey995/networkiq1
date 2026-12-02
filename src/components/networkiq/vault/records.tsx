import { useEffect,useState } from 'react';
import { Link } from '@tanstack/react-router';
import { FileText,FolderPlus,Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { type Evidence,matchEvidence } from '@/lib/vault-model';
import { useVault } from './context';
export function EvidenceList({records,initialQuery='',search=true}:{records:Evidence[];initialQuery?:string;search?:boolean}){
  const [query,setQuery]=useState(initialQuery);const [limit,setLimit]=useState(40);const v=useVault();
  useEffect(()=>{setQuery(initialQuery);setLimit(40);},[initialQuery]);
  const filtered=search?matchEvidence(records,query):records;
  async function add(id:string,collectionId:string){if(!v.data)return;try{await v.save({...v.data,collections:v.data.collections.map(c=>c.id===collectionId?{...c,items:[...new Set([...c.items,id])]}:c)});toast.success('Saved to encrypted collection');}catch(e){toast.error(e instanceof Error?e.message:'Save failed.');}}
  return <div>{search&&<div className="mb-5 flex items-center gap-3"><Search className="size-4 text-muted-foreground"/><input className="input-control" aria-label="Search archive evidence" placeholder="Search names, topics, roles or companies" value={query} onChange={e=>{setQuery(e.target.value);setLimit(40);}}/></div>}<p className="mb-3 text-xs text-muted-foreground">{filtered.length.toLocaleString()} matching records</p><div className="divide-y border-y">{filtered.slice(0,limit).map(r=><article className="flex min-w-0 items-start gap-3 py-4" key={r.id}><FileText className="mt-1 size-4 shrink-0 text-primary"/><div className="min-w-0 flex-1"><Link className="break-words text-sm font-semibold text-primary" to={r.kind==='connections'?'/person/$id':'/document/$id'} params={{id:r.id}}>{r.title||'Archive record'}</Link><p className="mt-1 line-clamp-3 break-words text-xs leading-6 text-muted-foreground">{r.content}</p><p className="mt-2 break-words text-[10px] text-muted-foreground">{r.file} · {r.date?new Date(r.date).toLocaleDateString():'Date not recorded'}</p></div><DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" disabled={v.saving} title="Save to collection"><FolderPlus className="size-4"/></Button></DropdownMenuTrigger><DropdownMenuContent>{v.data?.collections.length?v.data.collections.map(c=><DropdownMenuItem key={c.id} onSelect={()=>void add(r.id,c.id)}>{c.name}</DropdownMenuItem>):<DropdownMenuItem asChild><Link to="/collections">Create a collection</Link></DropdownMenuItem>}</DropdownMenuContent></DropdownMenu></article>)}</div>{!filtered.length&&<p className="py-10 text-sm text-muted-foreground">No evidence found in your imported records.</p>}{limit<filtered.length&&<Button className="mt-4" variant="outline" onClick={()=>setLimit(n=>n+40)}>Show more</Button>}</div>;
}
