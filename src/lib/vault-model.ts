import { z } from 'zod';
import { extractTopics, type ParsedRecord } from './archive-parser';

export const envelopeSchema = z.object({version:z.literal(1),algorithm:z.literal('AES-256-GCM'),iv:z.string(),ciphertext:z.string()});
export const evidenceSchema = z.object({id:z.string(),kind:z.string(),title:z.string(),content:z.string(),person:z.string(),company:z.string(),role:z.string(),date:z.string().nullable(),topics:z.array(z.string()),file:z.string(),url:z.string().default('')});
export type Evidence = z.infer<typeof evidenceSchema>;
const sourceSchema=z.object({id:z.string(),title:z.string(),type:z.string(),file:z.string()});
const chatSchema=z.object({id:z.string(),title:z.string(),date:z.string(),messages:z.array(z.object({id:z.string(),role:z.enum(['user','assistant']),content:z.string(),sources:z.array(sourceSchema)}))});
export const workspaceSchema=z.object({version:z.literal(1),records:z.array(evidenceSchema),chats:z.array(chatSchema),collections:z.array(z.object({id:z.string(),name:z.string(),description:z.string(),items:z.array(z.string())})),archives:z.array(z.object({id:z.string(),name:z.string(),mime:z.string(),date:z.string(),parts:z.number().int().positive().default(1)})),recordSets:z.array(z.string()).default([]),resumes:z.array(z.object({id:z.string(),title:z.string(),content:z.string(),date:z.string()})),legacyMigrated:z.boolean().default(false),legacy:z.record(z.string(),z.unknown()).default({})});
export type VaultWorkspace=z.infer<typeof workspaceSchema>;
export const emptyVault = ():VaultWorkspace=>({version:1,records:[],chats:[],collections:[],archives:[],recordSets:[],resumes:[],legacyMigrated:false,legacy:{}});
export function fromParsed(record:ParsedRecord):Evidence {
  return {id:crypto.randomUUID(),kind:record.kind,title:record.name||record.content.split('\n')[0]?.slice(0,120)||record.kind,content:record.content,person:record.person,company:record.company,role:record.role,date:record.date,topics:record.topics,file:record.source_file,url:record.url};
}
/** Drops records already saved, so re-importing an archive does not duplicate it. */
export function newRecords(existing:Evidence[],incoming:Evidence[]):Evidence[]{
  const key=(r:Evidence)=>JSON.stringify([r.content,r.kind==='resume'?'':r.date,r.person,r.url]);
  const seen=new Set(existing.map(key));
  return incoming.filter(r=>!seen.has(key(r)));
}
export function matchEvidence(records:Evidence[],query:string):Evidence[]{
  const terms=query.toLowerCase().split(/[^a-z0-9+#.]+/).filter(t=>t.length>2&&!['who','what','which','your','from','with','that','have','network','most','about','could','likely','show','find','strongest','professional','interests'].includes(t));
  if(!terms.length)return records;
  return records.map(record=>({record,score:terms.reduce((n,t)=>n+(`${record.title} ${record.company} ${record.role} ${record.content} ${record.topics.join(' ')}`.toLowerCase().includes(t)?1:0),0)})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).map(r=>r.record);
}
export function topicPatterns(records:Evidence[]){
  const counts=new Map<string,{count:number;ids:string[]}>();
  for(const r of records)for(const topic of new Set(r.topics)){const value=counts.get(topic)??{count:0,ids:[]};value.count++;value.ids.push(r.id);counts.set(topic,value);}
  return [...counts].map(([topic,v])=>({topic,...v})).sort((a,b)=>b.count-a.count);
}
export function leadEvidence(records:Evidence[],query:string){
  return matchEvidence(records.filter(r=>r.kind==='connections'),query);
}
export function interactionTimeline(records:Evidence[]){
  return records.filter(r=>['messages','comments','invitations','reactions'].includes(r.kind)).sort((a,b)=>(b.date??'').localeCompare(a.date??''));
}
export function localResume(records:Evidence[]):string{
  const selected=records.filter(r=>['profile','employment','resume'].includes(r.kind));
  return selected.length?`# Archive-based resume\n\n${selected.map((r,i)=>`## ${r.title}\n\n${r.content}\n\n[${i+1}](${`#archive-source-${r.id}`})`).join('\n\n')}\n\n_Review dates, permissions and contact details before sharing._`:'No profile, employment or resume evidence found. Import your archive or a past resume first.';
}
export function resumeEvidence(title:string,content:string):Evidence{return {id:crypto.randomUUID(),kind:'resume',title,content,person:'',company:'',role:'',date:new Date().toISOString(),topics:extractTopics(content),file:title,url:''};}
export const cloudRequestSchema=z.object({consent:z.literal(true),question:z.string().min(2).max(4000),evidence:z.array(evidenceSchema.extend({content:z.string().max(6000)})).min(1).max(24)});
export function requireCloudConsent(enabled:boolean,requestConsent:boolean){if(!enabled||!requestConsent)throw new Error('Cloud AI is off. Enable it and approve this request before sending data.');}
