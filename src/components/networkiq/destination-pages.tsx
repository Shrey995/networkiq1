import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft,ArrowRight,Search,Sparkles,FileText,Users,Loader2,ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { initials,safeExternalUrl } from '@/lib/networkiq';
import { askNetworkIQ,searchKnowledge } from '@/lib/assistant.functions';
import { Shell,modules } from './shell';
import { useWorkspace } from './workspace';
import { AnswerContent } from './answer-content';

function QueryState({loading,error,empty}:{loading:boolean;error:Error|null;empty:boolean}){
  if(loading)return <div className="empty-state"><Loader2 className="size-5 animate-spin text-primary"/><p>Loading your archive…</p></div>;
  if(error)return <p role="alert" className="p-6 text-sm text-destructive">{error.message}</p>;
  if(empty)return <div className="empty-state"><FileText className="size-7 text-muted-foreground"/><h2 className="text-sm font-medium">No matching archive records</h2><p>Import an archive or try a different search.</p></div>;
  return null;
}

export function IntelligencePage({module,initialQuery=''}:{module:typeof modules[number]['short'];initialQuery?:string}){
  const config=modules.find(m=>m.short===module)??modules[0];const {data:workspace}=useWorkspace();
  const [input,setInput]=useState(initialQuery);const [query,setQuery]=useState(initialQuery);const [page,setPage]=useState(0);
  const people=module==='People'||module==='Career';
  const peopleResult=useQuery({queryKey:['directory',query,page],enabled:people,queryFn:async()=>{
    let q=supabase.from('connections').select('*',{count:'exact'}).order('name').range(page*50,page*50+49);
    const term=query.replace(/[%_,()]/g,' ').trim();if(term)q=q.or(`name.ilike.%${term}%,company.ilike.%${term}%,role.ilike.%${term}%,headline.ilike.%${term}%`);
    const result=await q;if(result.error)throw new Error(result.error.message);return {rows:result.data,count:result.count??0};
  }});
  const recordsResult=useQuery({queryKey:['archive-directory',module,query,page],enabled:!people,queryFn:async()=>{
    let q=supabase.from('documents').select('*',{count:'exact'}).order('occurred_at',{ascending:false,nullsFirst:false}).range(page*50,page*50+49);
    if(module==='Relationships')q=q.eq('kind','messages');if(module==='Content')q=q.in('kind',['posts','comments','reactions']);
    const term=query.replace(/[%_]/g,' ').trim();if(term)q=q.ilike('content',`%${term}%`);
    const result=await q;if(result.error)throw new Error(result.error.message);return {rows:result.data,count:result.count??0};
  }});
  const result=people?peopleResult:recordsResult;const count=result.data?.count??0;
  return <Shell><div className="mb-7 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold">{config.name}</h1><p className="mt-2 text-sm text-muted-foreground">{config.description}</p></div><Button asChild><Link to="/ask" search={{q:config.question}}><Sparkles/>Ask NetworkIQ</Link></Button></div>
    {module!=='People'&&<div className="mb-6 flex flex-wrap gap-2">{workspace?.stats.topic_counts.map(t=><Button variant={query===t.topic?'secondary':'outline'} size="sm" key={t.topic} onClick={()=>{setInput(t.topic);setQuery(t.topic);setPage(0);}}>{t.topic}<span className="text-muted-foreground">{t.count}</span></Button>)}</div>}
    <form className="mb-5 flex gap-3" onSubmit={e=>{e.preventDefault();setQuery(input);setPage(0);}}><input className="input-control" aria-label="Search archive" value={input} onChange={e=>setInput(e.target.value)} placeholder={people?'Search people, companies or roles':'Search your archived content'}/><Button type="submit"><Search/>Search</Button></form>
    <div className="panel"><QueryState loading={result.isPending} error={result.error} empty={!result.isPending&&count===0}/>
    {people?peopleResult.data?.rows.map(p=><Link key={p.id} to="/person/$id" params={{id:p.id}} className="source-row flex items-center gap-4"><span className="icon-tile tone-blue shrink-0">{initials(p.name)}</span><div className="min-w-0 flex-1"><h2 className="text-sm font-semibold">{p.name}</h2><p className="mt-1 text-xs text-muted-foreground">{[p.role,p.company].filter(Boolean).join(' · ')||'No role or company exported'}</p><p className="mt-2 text-[10px] text-muted-foreground">Source: {p.source_file}</p></div><ArrowRight className="size-4 text-muted-foreground"/></Link>):recordsResult.data?.rows.map(d=><Link key={d.id} to="/document/$id" params={{id:d.id}} className="source-row block"><div className="mb-2 flex items-center gap-2"><span className="pill">{d.kind}</span><span className="text-[10px] text-muted-foreground">{d.source_file}</span></div><h2 className="text-sm font-semibold">{d.title}</h2><p className="mt-2 line-clamp-3 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">{d.content}</p></Link>)}
    </div><div className="mt-5 flex items-center justify-between"><span className="text-xs text-muted-foreground">{count.toLocaleString()} matching {people?'people':'records'}</span><div className="flex gap-2"><Button variant="outline" size="sm" disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</Button><Button variant="outline" size="sm" disabled={(page+1)*50>=count} onClick={()=>setPage(p=>p+1)}>Next</Button></div></div>
  </Shell>;
}

export function KnowledgePage({initialQuery=''}:{initialQuery?:string}){
  const [query,setQuery]=useState(initialQuery);const [submitted,setSubmitted]=useState(initialQuery);const search=useServerFn(searchKnowledge);
  const result=useQuery({queryKey:['knowledge-search',submitted],enabled:!!submitted,queryFn:()=>search({data:{query:submitted,mode:'keyword'}})});
  if(!submitted)return <IntelligencePage module="Knowledge" initialQuery={initialQuery}/>;
  return <Shell><h1 className="mb-6 text-2xl font-semibold">Knowledge Base</h1><form className="mb-5 flex gap-3" onSubmit={e=>{e.preventDefault();setSubmitted(query);}}><input className="input-control" aria-label="Search knowledge" value={query} onChange={e=>setQuery(e.target.value)}/><Button><Search/>Search</Button></form><div className="panel"><QueryState loading={result.isPending} error={result.error} empty={!result.data?.length}/>{result.data?.map(d=><Link key={d.id} to="/document/$id" params={{id:d.id}} className="source-row block"><h2 className="text-sm font-semibold">{d.title}</h2><p className="mt-2 line-clamp-3 text-xs text-muted-foreground">{d.content}</p><p className="mt-2 text-[10px] text-muted-foreground">Source: {d.source_file}</p></Link>)}</div></Shell>;
}

export function AskPage({initialQuery=''}:{initialQuery?:string}){
  const [question,setQuestion]=useState(initialQuery);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [answer,setAnswer]=useState<Awaited<ReturnType<typeof askNetworkIQ>>|null>(null);const ask=useServerFn(askNetworkIQ);
  async function submit(){if(!question.trim())return;setBusy(true);setError('');try{setAnswer(await ask({data:{question,module:'unified',mode:'hybrid',...(answer?.conversationId?{conversationId:answer.conversationId}:{})}}));}catch(e){setError(e instanceof Error?e.message:'Your question could not be answered.');}finally{setBusy(false);}}
  return <Shell><div className="mb-8"><span className="icon-tile tone-blue mb-4"><Sparkles/></span><h1 className="text-2xl font-semibold">Ask NetworkIQ</h1><p className="mt-2 text-sm text-muted-foreground">Your questions. Your archive. Evidence at every step.</p></div><form className="mb-6 flex flex-col gap-3" onSubmit={e=>{e.preventDefault();void submit();}}><textarea className="input-control" aria-label="Your question" value={question} onChange={e=>setQuestion(e.target.value)} placeholder="What would you like to know about your network?" maxLength={4000}/><Button className="self-end" disabled={busy||question.trim().length<2}>{busy?<Loader2 className="animate-spin"/>:<Sparkles/>}{busy?'Searching your archive…':'Ask NetworkIQ'}</Button></form>{error&&<p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
    {answer?<section><div className="panel p-6"><h2 className="mb-4 text-sm font-semibold">Answer</h2><AnswerContent text={answer.answer} sources={answer.sources}/>{answer.interpretations.length>0&&<div className="mt-6 border-t pt-4"><h3 className="mb-2 text-xs font-semibold">AI interpretations</h3>{answer.interpretations.map((s,i)=><AnswerContent key={i} text={s} sources={answer.sources}/>)}</div>}</div><h2 className="mb-3 mt-6 text-sm font-semibold">Supporting sources</h2>{answer.sources.map((s,i)=><div key={s.id} className="panel mb-3 p-4"><Link className="break-words text-sm font-medium text-primary" to={s.type==='connection'?'/person/$id':'/document/$id'} params={{id:s.id}}><span className="mr-2 text-xs text-muted-foreground">[{i+1}]</span>{s.title}</Link><p className="mt-1 break-words text-xs text-muted-foreground">{s.file}</p></div>)}</section>:<div className="grid gap-3 md:grid-cols-2">{modules.slice(0,4).map(m=><Button key={m.name} variant="outline" className="h-auto justify-start whitespace-normal p-4 text-left text-xs" onClick={()=>setQuestion(m.question)}><m.icon/>{m.question}</Button>)}</div>}
  </Shell>;
}

export function DetailPage({id,kind}:{id:string;kind:'person'|'document'}){
  const person=useQuery({queryKey:['person',id],enabled:kind==='person',queryFn:async()=>{const r=await supabase.from('connections').select('*').eq('id',id).single();if(r.error)throw new Error('This person is unavailable in your workspace.');return r.data;}});
  const document=useQuery({queryKey:['document',id],enabled:kind==='document',queryFn:async()=>{const r=await supabase.from('documents').select('*').eq('id',id).single();if(r.error)throw new Error('This document is unavailable in your workspace.');return r.data;}});
  const query=kind==='person'?person:document;const p=person.data;const d=document.data;const external=p?safeExternalUrl(p.url):undefined;
  return <Shell><Button variant="link" className="mb-6 p-0" asChild><Link to={kind==='person'?'/people':'/knowledge'}><ArrowLeft/>Back</Link></Button><QueryState loading={query.isPending} error={query.error} empty={false}/>{p&&<section><span className="icon-tile tone-blue mb-4">{initials(p.name)}</span><h1 className="text-2xl font-semibold">{p.name}</h1><p className="mt-2 text-muted-foreground">{[p.role,p.company].filter(Boolean).join(' · ')}</p>{p.headline&&<p className="mt-4 text-sm">{p.headline}</p>}{p.location&&<p className="mt-2 text-sm">{p.location}</p>}{external&&<a className="mt-4 inline-block text-sm text-primary" href={external} target="_blank" rel="noreferrer">LinkedIn profile</a>}<div className="mt-5 flex flex-wrap gap-2">{p.topics.map(t=><span key={t} className="pill">{t}</span>)}</div><h2 className="mb-3 mt-8 text-sm font-semibold">Archived evidence</h2><div className="panel p-5"><p className="mb-3 text-xs text-muted-foreground">Source: {p.source_file}</p><dl className="space-y-3">{Object.entries(p.raw??{}).map(([k,v])=><div key={k}><dt className="text-xs font-medium">{k}</dt><dd className="break-words text-xs text-muted-foreground">{typeof v==='string'?v:JSON.stringify(v)}</dd></div>)}</dl></div></section>}{d&&<section><span className="pill">{d.kind}</span><h1 className="mt-4 text-2xl font-semibold">{d.title}</h1><p className="mt-3 text-xs text-muted-foreground">Source: {d.source_file}{d.occurred_at?` · ${new Date(d.occurred_at).toLocaleDateString()}`:''}</p><div className="panel mt-6 whitespace-pre-wrap break-words p-6 text-sm leading-7">{d.content}</div><Button className="mt-5" asChild><Link to="/ask" search={{q:`Summarize this archived record: ${d.title}`}}><Sparkles/>Ask about this record</Link></Button></section>}</Shell>;
}

export function CollectionsPage(){const {data,error,isPending}=useWorkspace();return <Shell><h1 className="mb-6 text-2xl font-semibold">Collections</h1><QueryState loading={isPending} error={error} empty={!data?.collections.length}/><div className="grid gap-4 md:grid-cols-2">{data?.collections.map(c=><section key={c.id} className="panel p-5"><h2 className="text-sm font-semibold">{c.name}</h2><p className="mt-2 text-xs text-muted-foreground">{c.description}</p><div className="mt-4 space-y-3">{c.collection_items.map(item=><Link key={item.id} className="flex items-center gap-2 text-xs text-primary" to="/document/$id" params={{id:item.document_id}}><FileText className="size-3.5"/>Open saved record</Link>)}</div></section>)}</div></Shell>;}

export function SettingsPage(){const {data,error,isPending}=useWorkspace();return <Shell><h1 className="mb-6 text-2xl font-semibold">Settings</h1><QueryState loading={isPending} error={error} empty={false}/>{data&&<div className="space-y-8"><section><h2 className="mb-3 text-sm font-semibold">Account</h2><div className="panel p-5"><p className="text-sm">{data.profile?.name||'Personal account'}</p><p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4"/>Private workspace</p></div></section><section><h2 className="mb-3 text-sm font-semibold">Import history</h2><div className="panel">{data.imports.length?data.imports.map(i=><div key={i.id} className="source-row"><h3 className="text-sm font-medium">{i.name}</h3><p className="mt-2 text-xs text-muted-foreground">{i.status} · {new Date(i.created_at).toLocaleDateString()}</p>{i.error&&<p className="mt-2 text-xs text-destructive">{i.error}</p>}</div>):<div className="empty-state"><Users className="text-muted-foreground"/><p>No archives imported yet.</p></div>}</div></section></div>}</Shell>;}