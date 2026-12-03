import { useEffect,useState } from 'react';
import { Link } from '@tanstack/react-router';
import { FolderPlus,Search } from 'lucide-react';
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
  return <div>{search&&<div className="mb-5 flex items-center gap-3"><Search className="size-4 shrink-0 text-muted-foreground"/><input className="input-control" aria-label="Search archive evidence" placeholder="Search names, topics, roles or companies" value={query} onChange={e=>{setQuery(e.target.value);setLimit(40);}}/></div>}<p className="mb-3 text-xs text-muted-foreground">{filtered.length.toLocaleString()} matching records</p><div className="flex flex-wrap gap-2 border-y py-5">{filtered.slice(0,limit).map(r=><div className="flex max-w-full min-w-0 items-center rounded-full border bg-secondary pl-4 pr-1" key={r.id}><Button asChild variant="link" className="h-auto min-w-0 whitespace-normal break-words py-2 pr-2 text-left text-xs"><Link title={`${r.company} ${r.role}`.trim()||r.kind} to={r.kind==='connections'?'/person/$id':'/document/$id'} params={{id:r.id}}>{r.title||'Archive record'}</Link></Button><DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="size-8 shrink-0 rounded-full" disabled={v.saving} title="Save to collection"><FolderPlus className="size-3"/></Button></DropdownMenuTrigger><DropdownMenuContent>{v.data?.collections.length?v.data.collections.map(c=><DropdownMenuItem key={c.id} onSelect={()=>void add(r.id,c.id)}>{c.name}</DropdownMenuItem>):<DropdownMenuItem asChild><Link to="/collections">Create a collection</Link></DropdownMenuItem>}</DropdownMenuContent></DropdownMenu></div>)}</div>{!filtered.length&&<p className="py-10 text-sm text-muted-foreground">No evidence found in your imported records.</p>}{limit<filtered.length&&<Button className="mt-4 rounded-full" variant="outline" onClick={()=>setLimit(n=>n+40)}>Show more</Button>}</div>;
}
