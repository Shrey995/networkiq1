import { describe,it,expect } from 'vitest';
import { cloudRequestSchema,requireCloudConsent,topicPatterns,interactionTimeline,leadEvidence,localResume,type Evidence } from '@/lib/vault-model';
const base:Evidence={id:'record-a',kind:'connections',title:'Asha',content:'Product leader at Example',person:'Asha',company:'Example',role:'Product leader',date:null,topics:['Product Management'],file:'connections.csv',url:''};
describe('consent-based cloud AI',()=>{
 it('rejects a request without explicit consent',()=>{expect(cloudRequestSchema.safeParse({question:'Summarize',evidence:[base]}).success).toBe(false);});
 it('rejects opted-out accounts even when request consent is true',()=>{expect(()=>requireCloudConsent(false,true)).toThrow('Cloud AI is off');});
 it('rejects missing request consent even for opted-in accounts',()=>{expect(()=>requireCloudConsent(true,false)).toThrow('Cloud AI is off');});
 it('allows only explicitly opted-in, approved requests',()=>{expect(()=>requireCloudConsent(true,true)).not.toThrow();});
});
describe('encrypted archive local insights',()=>{
 it('counts evidence topics across every record, once per record',()=>{const rows=Array.from({length:75},(_,i)=>({...base,id:String(i),topics:['Product Management','Product Management']}));expect(topicPatterns(rows)[0]?.count).toBe(75);});
 it('uses only recorded professional keyword matches for lead research',()=>{expect(leadEvidence([base,{...base,id:'message',kind:'messages'}],'Product')).toEqual([base]);expect(leadEvidence([base],'angel investor')).toEqual([]);});
 it('orders recorded interactions by date without inventing dates',()=>{const rows=[{...base,id:'old',kind:'messages',date:'2020-01-01'},{...base,id:'new',kind:'comments',date:'2025-01-01'},base];expect(interactionTimeline(rows).map(r=>r.id)).toEqual(['new','old']);});
 it('builds resumes only from recorded employment, profile or resume evidence',()=>{expect(localResume([base])).toContain('No profile');const employment={...base,kind:'employment',content:'Engineer at Example 2022–2024'};expect(localResume([employment])).toContain('Engineer at Example 2022–2024');expect(localResume([employment])).not.toContain('CEO');});
});
