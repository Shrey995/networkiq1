import { useEffect,useRef,useState } from 'react';
import { Link,useNavigate } from '@tanstack/react-router';
import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Sparkles,Loader2,Plus,Trash2,MessageSquare,FileText,Trophy,Lock,Download,ShieldCheck,Folder,Palette,Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuLabel,DropdownMenuSeparator,DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { supabase } from '@/integrations/supabase/client';
import { askNetworkIQ } from '@/lib/assistant.functions';
import { listConversations,getConversation,deleteConversation,exportWorkspace,buildResume } from '@/lib/features.functions';
import { deleteWorkspaceData } from '@/lib/workspace.functions';
import { computeProgress } from '@/lib/gamification';
import type { AnswerSource } from '@/lib/answer-citations';
import { Shell } from './shell';
import { useWorkspace } from './workspace';
import { AnswerContent } from './answer-content';

export const samplePrompts=[
  {group:'Fundraising',items:['Who in my network is most likely to be an angel investor?','Which connections work at VC firms or accelerators?','Who could warm-intro me to an investor?']},
  {group:'Career',items:['Which connections could refer me to a product role?','Who are the founders and CEOs in my network?','Which companies appear most in my network?']},
  {group:'Relationships',items:['Who have I not talked to in over a year that I should reconnect with?','Who messages me most often and about what?','Draft a reconnection note to someone I discussed AI with']},
  {group:'Content & learning',items:['What topics do I post about most?','Which saved resources should I revisit this week?','What expertise does my archive show I have?']},
];

/* ---------- Chat threads ---------- */
type Msg={id:string;role:string;content:string;sources:AnswerSource[];interpretations?:string[]};
export function ChatView({conversationId,initialQuery=''}:{conversationId?:string;initialQuery?:string}){
  const qc=useQueryClient();const navigate=useNavigate();const list=useServerFn(listConversations);const get=useServerFn(getConversation);const ask=useServerFn(askNetworkIQ);const del=useServerFn(deleteConversation);
  const threads=useQuery({queryKey:['conversations'],queryFn:()=>list()});
  const thread=useQuery({queryKey:['conversation',conversationId],enabled:!!conversationId,queryFn:()=>get({data:{id:conversationId!}})});
  const [question,setQuestion]=useState(initialQuery);const [pending,setPending]=useState<Msg[]>([]);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const box=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>{setPending([]);setError('');box.current?.focus();},[conversationId]);
  const messages:Msg[]=[...(thread.data?.messages??[]),...pending];
  async function submit(text=question){const q=text.trim();if(q.length<2||busy)return;setBusy(true);setError('');setQuestion('');setPending(p=>[...p,{id:'u'+Date.now(),role:'user',content:q,sources:[]}]);
    try{const r=await ask({data:{question:q,module:'unified',mode:'hybrid',...(conversationId?{conversationId}:{})}});
      await qc.invalidateQueries({queryKey:['conversations']});
      if(!conversationId&&r.conversationId){void navigate({to:'/chat/$id',params:{id:r.conversationId}});return;}
      if(!r.conversationId){setPending(p=>[...p,{id:'a'+Date.now(),role:'assistant',content:r.answer,sources:r.sources,interpretations:r.interpretations}]);return;}
      await qc.invalidateQueries({queryKey:['conversation',conversationId]});setPending([]);
    }catch(e){setError(e instanceof Error?e.message:'Your question could not be answered.');setQuestion(q);setPending(p=>p.slice(0,-1));}finally{setBusy(false);box.current?.focus();}}
  const remove=useMutation({mutationFn:(id:string)=>del({data:{id}}),onSuccess:async(_,id)=>{await qc.invalidateQueries({queryKey:['conversations']});if(id===conversationId)void navigate({to:'/ask'});}});
  return <Shell><div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
    <aside className="panel h-fit p-3"><Button asChild className="mb-3 w-full"><Link to="/ask"><Plus/>New chat</Link></Button><div className="nav-label !pt-2">Saved chats</div>
      {threads.isPending&&<Loader2 className="m-3 size-4 animate-spin"/>}{threads.data?.length===0&&<p className="px-3 py-2 text-xs text-muted-foreground">No saved chats yet.</p>}
      <div className="max-h-[60vh] space-y-1 overflow-y-auto">{threads.data?.map(t=><div key={t.id} className={`group flex items-center gap-1 rounded-md ${t.id===conversationId?'bg-secondary':''}`}><Link to="/chat/$id" params={{id:t.id}} className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-xs"><MessageSquare className="size-3.5 shrink-0 text-muted-foreground"/><span className="truncate">{t.title}</span></Link><Button variant="ghost" size="icon" className="size-7 shrink-0" title="Delete chat" onClick={()=>remove.mutate(t.id)}><Trash2 className="size-3.5"/></Button></div>)}</div></aside>
    <section className="min-w-0"><div className="mb-6"><h1 className="text-2xl font-semibold">{thread.data?.title??'Ask NetworkIQ'}</h1><p className="mt-1 text-sm text-muted-foreground">Your questions. Your archive. Evidence at every step.</p></div>
      {thread.error&&<p role="alert" className="text-sm text-destructive">{thread.error.message}</p>}
      <div className="space-y-5">{messages.map(m=>m.role==='user'?<div key={m.id} className="ml-auto w-fit max-w-[85%] rounded-lg bg-primary px-4 py-3 text-sm text-primary-foreground">{m.content}</div>:<div key={m.id} className="panel p-5"><div className="mb-2 flex items-center gap-2 text-xs font-semibold text-primary"><span className="icon-tile tone-blue !size-6"><MessageSquare className="size-3.5"/></span>NetworkIQ</div><AnswerContent text={m.content} sources={m.sources}/>{m.interpretations?.length?<div className="mt-4 border-t pt-3"><h3 className="mb-1 text-xs font-semibold">AI interpretations</h3>{m.interpretations.map((s,i)=><AnswerContent key={i} text={s} sources={m.sources}/>)}</div>:null}{m.sources.length>0&&<div className="mt-4 flex flex-wrap gap-2 border-t pt-3">{m.sources.map((s,i)=><Link key={s.id} className="pill" to={s.type==='connection'?'/person/$id':'/document/$id'} params={{id:s.id}}>[{i+1}] {s.title.slice(0,40)}</Link>)}</div>}</div>)}
        {busy&&<div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin"/>Searching your archive…</div>}</div>
      {!conversationId&&messages.length===0&&<div className="mb-6 grid gap-4 md:grid-cols-2">{samplePrompts.map(g=><div key={g.group}><div className="eyebrow mb-2">{g.group}</div><div className="space-y-2">{g.items.map(p=><Button key={p} variant="outline" className="h-auto w-full justify-start whitespace-normal p-3 text-left text-xs" onClick={()=>void submit(p)}><Sparkles className="shrink-0"/>{p}</Button>)}</div></div>)}</div>}
      {error&&<p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
      <form className="mt-6 flex flex-col gap-3" onSubmit={e=>{e.preventDefault();void submit();}}><textarea ref={box} autoFocus className="input-control !h-24 py-3" aria-label="Your question" value={question} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();void submit();}}} placeholder="Ask anything about your network…" maxLength={4000}/><Button className="self-end" disabled={busy||question.trim().length<2}>{busy?<Loader2 className="animate-spin"/>:<Sparkles/>}Ask</Button></form>
    </section></div></Shell>;
}

/* ---------- Resume & profile builder ---------- */
export function ResumePage(){
  const build=useServerFn(buildResume);const [target,setTarget]=useState('');const [style,setStyle]=useState<'resume'|'linkedin'|'pitch'>('resume');
  const m=useMutation({mutationFn:()=>build({data:{target,style}})});
  return <Shell><h1 className="text-2xl font-semibold">Resume & Profile Builder</h1><p className="mt-2 mb-6 text-sm text-muted-foreground">Drafts built only from your imported profile, positions, posts and saved items. Missing facts are flagged, never invented.</p>
    <div className="panel mb-6 space-y-4 p-5"><div className="flex flex-wrap gap-2">{([['resume','Resume'],['linkedin','LinkedIn About'],['pitch','Investor pitch bio']] as const).map(([k,l])=><Button key={k} size="sm" variant={style===k?'default':'outline'} onClick={()=>setStyle(k)}>{l}</Button>)}</div>
      <input className="input-control" aria-label="Target role" value={target} onChange={e=>setTarget(e.target.value)} placeholder="Target role or audience (e.g. Senior PM at a fintech, seed investors)"/>
      <Button disabled={m.isPending} onClick={()=>m.mutate()}>{m.isPending?<Loader2 className="animate-spin"/>:<FileText/>}{m.isPending?'Drafting from your archive…':'Generate draft'}</Button>
      {m.error&&<p role="alert" className="text-sm text-destructive">{m.error.message}</p>}</div>
    {m.data&&<div className="panel p-6"><div className="mb-4 flex items-center justify-between gap-3"><span className="text-xs text-muted-foreground">Based on {m.data.evidenceCount} archive records</span><div className="flex gap-2"><Button size="sm" variant="outline" onClick={()=>{void navigator.clipboard.writeText(m.data.markdown);toast.success('Copied');}}><Copy/>Copy</Button><Button size="sm" variant="outline" onClick={()=>download('networkiq-draft.md',m.data.markdown,'text/markdown')}><Download/>Download</Button></div></div><AnswerContent text={m.data.markdown} sources={[]}/></div>}
  </Shell>;
}

function download(name:string,body:string,type:string){const url=URL.createObjectURL(new Blob([body],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}

/* ---------- Achievements ---------- */
export function AchievementsPage(){
  const {data}=useWorkspace();const list=useServerFn(listConversations);const threads=useQuery({queryKey:['conversations'],queryFn:()=>list()});
  const p=computeProgress({connections:data?.stats.connections??0,documents:data?.stats.documents??0,topics:data?.stats.topics??0,chats:threads.data?.length??0,collections:data?.collections.length??0,goals:data?.goals.length??0});
  return <Shell><h1 className="text-2xl font-semibold">Achievements</h1><p className="mt-2 mb-6 text-sm text-muted-foreground">Earn XP by exploring your network. All progress is based on your real activity.</p>
    <div className="panel mb-6 p-6"><div className="flex items-center gap-4"><span className="icon-tile tone-amber !size-14"><Trophy className="size-7"/></span><div className="flex-1"><div className="eyebrow">Level {p.level}</div><div className="text-xl font-semibold">{p.title}</div><Progress className="mt-3" value={p.pct}/><p className="mt-2 text-xs text-muted-foreground">{p.xp} XP · {p.toNext} XP to level {p.level+1}</p></div></div></div>
    <div className="grid gap-4 md:grid-cols-3">{p.badges.map(b=><div key={b.name} className={`panel p-5 ${b.earned?'':'opacity-60'}`}><div className="mb-2 flex items-center gap-2">{b.earned?<Trophy className="size-4 text-amber"/>:<Lock className="size-4 text-muted-foreground"/>}<h2 className="text-sm font-semibold">{b.name}</h2></div><p className="text-xs text-muted-foreground">{b.description}</p><Progress className="mt-3" value={Math.min(100,b.progress/b.goal*100)}/><p className="mt-1 text-[10px] text-muted-foreground">{Math.min(b.progress,b.goal)}/{b.goal}</p></div>)}</div>
  </Shell>;
}

/* ---------- Collections ---------- */
export function CollectionsPage(){
  const {data,isPending}=useWorkspace();const qc=useQueryClient();const [name,setName]=useState('');const [desc,setDesc]=useState('');
  const docs=useQuery({queryKey:['collection-docs',data?.collections.flatMap(c=>c.collection_items.map(i=>i.document_id)).join()],enabled:!!data,queryFn:async()=>{const ids=data!.collections.flatMap(c=>c.collection_items.map(i=>i.document_id));if(!ids.length)return {} as Record<string,string>;const r=await supabase.from('documents').select('id,title').in('id',ids);if(r.error)throw new Error(r.error.message);return Object.fromEntries(r.data.map(d=>[d.id,d.title]));}});
  async function create(){const {data:u}=await supabase.auth.getUser();if(!u.user||!name.trim())return;const r=await supabase.from('collections').insert({user_id:u.user.id,name:name.trim(),description:desc.trim()});if(r.error){toast.error(r.error.message);return;}setName('');setDesc('');await qc.invalidateQueries({queryKey:['workspace']});}
  async function remove(table:'collections'|'collection_items',id:string){const r=await supabase.from(table).delete().eq('id',id);if(r.error)toast.error(r.error.message);await qc.invalidateQueries({queryKey:['workspace']});}
  return <Shell><h1 className="text-2xl font-semibold">Collections</h1><p className="mt-2 mb-6 text-sm text-muted-foreground">Group posts, messages and saved resources into themed folders — like “Investor research” or “Job search”. Save any record using the “Save to collection” button on its page.</p>
    <form className="panel mb-6 grid gap-3 p-5 md:grid-cols-[1fr_1fr_auto]" onSubmit={e=>{e.preventDefault();void create();}}><input className="input-control" aria-label="Collection name" value={name} onChange={e=>setName(e.target.value)} placeholder="Collection name"/><input className="input-control" aria-label="Description" value={desc} onChange={e=>setDesc(e.target.value)} placeholder="What is it for? (optional)"/><Button disabled={!name.trim()}><Plus/>Create</Button></form>
    {isPending&&<Loader2 className="animate-spin"/>}{data?.collections.length===0&&<div className="empty-state panel"><Folder className="text-muted-foreground"/><p>No collections yet. Create one above.</p></div>}
    <div className="grid gap-4 md:grid-cols-2">{data?.collections.map(c=><section key={c.id} className="panel p-5"><div className="flex items-start justify-between gap-2"><div><h2 className="text-sm font-semibold">{c.name}</h2><p className="mt-1 text-xs text-muted-foreground">{c.description}</p></div><Button variant="ghost" size="icon" title="Delete collection" onClick={()=>void remove('collections',c.id)}><Trash2 className="size-4"/></Button></div>
      <div className="mt-4 space-y-2">{c.collection_items.length===0&&<p className="text-xs text-muted-foreground">Empty — save records from Knowledge, Content or Relationships.</p>}{c.collection_items.map(item=><div key={item.id} className="flex items-center gap-2"><Link className="flex min-w-0 flex-1 items-center gap-2 text-xs text-primary" to="/document/$id" params={{id:item.document_id}}><FileText className="size-3.5 shrink-0"/><span className="truncate">{docs.data?.[item.document_id]??'Saved record'}</span></Link><Button variant="ghost" size="icon" className="size-6" title="Remove" onClick={()=>void remove('collection_items',item.id)}><Trash2 className="size-3"/></Button></div>)}</div></section>)}</div>
  </Shell>;
}

export function SaveToCollection({documentId}:{documentId:string}){
  const {data}=useWorkspace();const qc=useQueryClient();
  async function save(collectionId:string){const {data:u}=await supabase.auth.getUser();if(!u.user)return;const r=await supabase.from('collection_items').insert({user_id:u.user.id,collection_id:collectionId,document_id:documentId});if(r.error){toast.error(r.error.message);return;}toast.success('Saved to collection');await qc.invalidateQueries({queryKey:['workspace']});}
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" className="mt-5 ml-2"><Folder/>Save to collection</Button></DropdownMenuTrigger><DropdownMenuContent>{data?.collections.length?data.collections.map(c=><DropdownMenuItem key={c.id} onSelect={()=>void save(c.id)}>{c.name}</DropdownMenuItem>):<DropdownMenuItem asChild><Link to="/collections">Create a collection first</Link></DropdownMenuItem>}</DropdownMenuContent></DropdownMenu>;
}

/* ---------- Privacy & data controls ---------- */
export function PrivacyControls(){
  const exp=useServerFn(exportWorkspace);const wipe=useServerFn(deleteWorkspaceData);const qc=useQueryClient();const [busy,setBusy]=useState('');
  return <section><h2 className="mb-3 text-sm font-semibold">Privacy & your data rights</h2><div className="panel space-y-4 p-5 text-xs leading-relaxed text-muted-foreground">
    <p className="flex gap-2"><ShieldCheck className="size-4 shrink-0 text-success"/>Data is encrypted in transit (TLS) and at rest (AES-256) on our backend, isolated per account so only you can read it, and never used to train AI models. These controls support your rights under GDPR, India's DPDP Act, CCPA and similar laws: access, portability and erasure.</p>
    <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={!!busy} onClick={async()=>{setBusy('export');try{download(`networkiq-export-${new Date().toISOString().slice(0,10)}.json`,await exp(),'application/json');}catch(e){toast.error(e instanceof Error?e.message:'Export failed');}finally{setBusy('');}}}>{busy==='export'?<Loader2 className="animate-spin"/>:<Download/>}Export all my data</Button>
    <Button size="sm" variant="destructive" disabled={!!busy} onClick={async()=>{if(!confirm('Permanently delete all imports, chats, collections and goals? This cannot be undone.'))return;setBusy('wipe');try{await wipe();await qc.invalidateQueries();toast.success('Workspace erased. You are starting fresh.');}catch(e){toast.error(e instanceof Error?e.message:'Delete failed');}finally{setBusy('');}}}>{busy==='wipe'?<Loader2 className="animate-spin"/>:<Trash2/>}Erase everything & start fresh</Button></div></div></section>;
}

/* ---------- Themes ---------- */
const accents=[['blue','Ocean'],['violet','Violet'],['emerald','Emerald'],['rose','Rose'],['amber','Sunset']] as const;
export function ThemePicker(){
  const [mode,setMode]=useState<'light'|'dark'>('light');const [accent,setAccent]=useState('blue');
  useEffect(()=>{setMode(localStorage.getItem('niq-mode')==='dark'?'dark':'light');setAccent(localStorage.getItem('niq-accent')??'blue');},[]);
  useEffect(()=>{const el=document.documentElement;el.classList.toggle('dark',mode==='dark');el.dataset['accent']=accent;localStorage.setItem('niq-mode',mode);localStorage.setItem('niq-accent',accent);},[mode,accent]);
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" title="Theme"><Palette className="size-4"/></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Mode</DropdownMenuLabel><DropdownMenuItem onSelect={()=>setMode('light')}>Light {mode==='light'&&'✓'}</DropdownMenuItem><DropdownMenuItem onSelect={()=>setMode('dark')}>Dark {mode==='dark'&&'✓'}</DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuLabel>Accent</DropdownMenuLabel>{accents.map(([k,l])=><DropdownMenuItem key={k} onSelect={()=>setAccent(k)}><span className="size-3 rounded-full" data-swatch={k}/>{l} {accent===k&&'✓'}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>;
}
