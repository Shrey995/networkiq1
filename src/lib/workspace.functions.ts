import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { statsSchema } from './networkiq';

export const getWorkspace = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
  const db=context.supabase;
  const [stats,profile,imports,people,documents,collections,goals]=await Promise.all([
    db.rpc('networkiq_stats'),db.from('profiles').select('*').eq('id',context.userId).single(),
    db.from('imports').select('*').order('created_at',{ascending:false}),
    db.from('connections').select('*').order('created_at',{ascending:false}).limit(6),
    db.from('documents').select('*').order('created_at',{ascending:false}).limit(8),
    db.from('collections').select('*,collection_items(*)').order('created_at',{ascending:false}),
    db.from('career_goals').select('*').order('created_at',{ascending:false}),
  ]);
  for(const result of [stats,profile,imports,people,documents,collections,goals])if(result.error)throw new Error(result.error.message);
  return {stats:statsSchema.parse(stats.data),profile:profile.data,imports:imports.data??[],people:people.data??[],documents:documents.data??[],collections:collections.data??[],goals:goals.data??[]};
});

export const deleteImport = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid()})).handler(async({data,context})=>{
  const {data:row,error}=await context.supabase.from('imports').select('storage_path').eq('id',data.id).single();
  if(error||!row)throw new Error('Import not found in your workspace.');
  const removed=await context.supabase.storage.from('archives').remove([row.storage_path]);if(removed.error)throw new Error(removed.error.message);
  const deleted=await context.supabase.from('imports').delete().eq('id',data.id);if(deleted.error)throw new Error(deleted.error.message);
  return {success:true};
});

export const deleteWorkspaceData = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
  const db=context.supabase;const {data:imports,error}=await db.from('imports').select('storage_path');if(error)throw new Error(error.message);
  if(imports?.length){const removed=await db.storage.from('archives').remove(imports.map(i=>i.storage_path));if(removed.error)throw new Error(removed.error.message);}
  for(const table of ['imports','collections','career_goals','conversations'] as const){const result=await db.from(table).delete().eq('user_id',context.userId);if(result.error)throw new Error(result.error.message);}
  return {success:true};
});