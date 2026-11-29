import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { parseArchive, contentHash, chunkText } from './archive-parser';
import type { Database, Json } from '@/integrations/supabase/types';

export const registerImport=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({name:z.string().min(1).max(200),path:z.string().max(300),hash:z.string().regex(/^[a-f0-9]{64}$/)})).handler(async({data,context})=>{
  if(!data.path.startsWith(`${context.userId}/`)||data.path.includes('..'))throw new Error('Invalid upload path.');
  const db=context.supabase;const existing=await db.from('imports').select('id').eq('content_hash',data.hash).maybeSingle();if(existing.data)return {id:existing.data.id,duplicate:true};
  const file=await db.storage.from('archives').download(data.path);if(file.error||!file.data)throw new Error('Uploaded archive is unavailable.');
  const bytes=new Uint8Array(await file.data.arrayBuffer());if(await contentHash(bytes)!==data.hash)throw new Error('Archive checksum mismatch.');
  const parsed=parseArchive(bytes,data.name);
  const row=await db.from('imports').insert({name:data.name,storage_path:data.path,content_hash:data.hash,user_id:context.userId,summary:{files:parsed.files,total:parsed.records.length,skipped:parsed.skipped,errors:parsed.errors}}).select('id').single();
  if(row.error||!row.data)throw new Error(row.error?.message||'Could not register archive.');
  const id=row.data.id;
  const files=await db.from('import_files').insert(parsed.files.map(f=>({user_id:context.userId,import_id:id,name:f.name,dataset:f.dataset,record_count:f.records})));
  if(files.error)throw new Error(files.error.message);
  const job=await db.from('processing_jobs').insert({user_id:context.userId,import_id:id});if(job.error)throw new Error(job.error.message);
  return {id,duplicate:false};
});

export const processImportBatch=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid(),resume:z.boolean().default(false)})).handler(async({data,context})=>{
  const db=context.supabase;
  const archive=await db.from('imports').select('*').eq('id',data.id).single();if(archive.error||!archive.data)throw new Error('Archive not found.');
  const job=await db.from('processing_jobs').select('*').eq('import_id',data.id).single();if(job.error||!job.data)throw new Error('Processing job not found.');
  let state=job.data;
  if(state.status==='completed')return {done:true,phase:'completed',progress:100,message:'Import complete.'};
  if(state.status==='paused'||state.status==='failed'){if(!data.resume)return {done:true,phase:state.status,progress:0,message:state.error||'Processing paused.'};await db.from('processing_jobs').update({status:'queued',lease_until:null,error:null}).eq('id',state.id);}
  const lock=await db.rpc('claim_networkiq_job',{job_id:state.id});if(lock.error)throw new Error(lock.error.message);if(!lock.data)return {done:true,phase:'busy',progress:0,message:'This import is already processing. Try again shortly.'};
  try {
    if(state.phase==='parse'){
      const file=await db.storage.from('archives').download(archive.data.storage_path);if(file.error||!file.data)throw new Error('Could not read archive.');
      const parsed=parseArchive(new Uint8Array(await file.data.arrayBuffer()),archive.data.name);
      const batch=parsed.records.slice(state.cursor,state.cursor+100);
      const connections:Database['public']['Tables']['connections']['Insert'][]=[];const documents:Database['public']['Tables']['documents']['Insert'][]=[];
      const relations:Database['public']['Tables']['entity_relationships']['Insert'][]=[];
      for(const r of batch){const hash=await contentHash(JSON.stringify(r.raw));const base={user_id:context.userId,import_id:data.id,source_file:r.source_file,raw:r.raw,content_hash:hash,topics:r.topics};
        if(r.kind==='connections'){connections.push({...base,name:r.name,company:r.company,role:r.role,headline:r.headline,location:r.location,url:r.url,connected_at:r.date});if(r.company)relations.push({user_id:context.userId,import_id:data.id,subject:r.name,predicate:'Works at',object:r.company,evidence:r.source_file});}
        documents.push({...base,kind:r.kind,title:r.name||r.content.split('\n')[0]?.slice(0,100)||r.kind,content:r.content,person:r.person,occurred_at:r.date});
        for(const t of r.topics)relations.push({user_id:context.userId,import_id:data.id,subject:r.name||r.person||r.source_file,predicate:'Mentions',object:t,evidence:r.source_file});
      }
      if(connections.length){const result=await db.from('connections').upsert(connections,{onConflict:'user_id,content_hash',ignoreDuplicates:true});if(result.error)throw new Error(result.error.message);}
      const inserted=await db.from('documents').upsert(documents,{onConflict:'user_id,content_hash',ignoreDuplicates:true}).select('id,content');if(inserted.error)throw new Error(inserted.error.message);
      const chunks=(inserted.data??[]).flatMap(d=>chunkText(d.content).map((content,position)=>({user_id:context.userId,document_id:d.id,content,position})));
      if(chunks.length){const r=await db.from('document_chunks').upsert(chunks,{onConflict:'document_id,position',ignoreDuplicates:true});if(r.error)throw new Error(r.error.message);}
      if(relations.length){const r=await db.from('entity_relationships').upsert(relations,{onConflict:'user_id,subject,predicate,object,import_id',ignoreDuplicates:true});if(r.error)throw new Error(r.error.message);}
      const cursor=state.cursor+batch.length;const finished=cursor>=parsed.records.length;
      const update=await db.from('processing_jobs').update({cursor:finished?0:cursor,phase:finished?'embed':'parse',status:'queued',lease_until:null}).eq('id',state.id);if(update.error)throw new Error(update.error.message);
      const count=await db.from('documents').select('id',{count:'exact',head:true}).eq('import_id',data.id);
      const summary={files:parsed.files,total:parsed.records.length,imported:count.count??0,duplicates:Math.max(0,cursor-(count.count??0)),skipped:parsed.skipped,errors:parsed.errors};
      await db.from('imports').update({status:finished?'embedding':'processing',summary}).eq('id',data.id);
      return {done:false,phase:finished?'embed':'parse',progress:Math.floor(cursor/parsed.records.length*70),message:`${cursor.toLocaleString()} of ${parsed.records.length.toLocaleString()} records processed`};
    }
    const profile=await db.from('profiles').select('preferences').eq('id',context.userId).single();const preferences=z.object({ai_enabled:z.boolean().optional()}).passthrough().parse(profile.data?.preferences??{});
    if(preferences.ai_enabled===false){await db.from('imports').update({status:'completed',error:'AI disabled: keyword search is available; embeddings were not generated.'}).eq('id',data.id);await db.from('processing_jobs').update({status:'completed',lease_until:null}).eq('id',state.id);return {done:true,phase:'completed',progress:100,message:'Import complete. AI processing is disabled.'};}
    const chunks=await db.from('document_chunks').select('id,content,documents!inner(import_id)').eq('documents.import_id',data.id).is('embedding',null).limit(16);if(chunks.error)throw new Error(chunks.error.message);
    if(!chunks.data?.length){await db.from('processing_jobs').update({status:'completed',lease_until:null}).eq('id',state.id);await db.from('imports').update({status:'completed',error:null}).eq('id',data.id);return {done:true,phase:'completed',progress:100,message:'Your archive is ready.'};}
    const { generateEmbeddings }=await import('@lovable.dev/ai-gateway');
    const embeddings=await generateEmbeddings({model:'openai/text-embedding-3-small',input:chunks.data.map(c=>c.content),dimensions:1536});
    for(const item of embeddings.data){const chunk=chunks.data[item.index];if(!chunk)throw new Error('Invalid embedding response.');const r=await db.from('document_chunks').update({embedding:JSON.stringify(item.embedding)}).eq('id',chunk.id);if(r.error)throw new Error(r.error.message);}
    await db.from('processing_jobs').update({status:'queued',cursor:state.cursor+chunks.data.length,lease_until:null}).eq('id',state.id);
    return {done:false,phase:'embed',progress:85,message:`${state.cursor+chunks.data.length} searchable chunks embedded`};
  }catch(error){const {GatewayError}=await import('@lovable.dev/ai-gateway');const paused=error instanceof GatewayError;const message=paused?`AI processing paused: ${error.httpStatus??''} ${error.code}. Resume only after resolving the service issue.`:error instanceof Error?error.message:'Processing failed.';
    await db.from('processing_jobs').update({status:paused?'paused':'failed',error:message,lease_until:null}).eq('id',state.id);await db.from('imports').update({status:paused?'paused':'failed',error:message}).eq('id',data.id);
    return {done:true,phase:paused?'paused':'failed',progress:0,message};}
});