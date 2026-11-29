import type { Database } from '@/integrations/supabase/types';
import { z } from 'zod';

export type Person = Database['public']['Tables']['connections']['Row'];
export type Document = Database['public']['Tables']['documents']['Row'];
export type ArchiveImport = Database['public']['Tables']['imports']['Row'];
export const statsSchema = z.object({
  connections: z.number(), documents: z.number(), companies: z.number(), topics: z.number(),
  messages: z.number(), chunks: z.number(), embedded: z.number(),
  topic_counts: z.array(z.object({topic:z.string(),count:z.number()})),
  kinds: z.array(z.object({kind:z.string(),count:z.number()})),
  activity: z.array(z.object({month:z.string(),count:z.number()})),
});
export type Stats = z.infer<typeof statsSchema>;
export const emptyStats: Stats = { connections:0,documents:0,companies:0,topics:0,messages:0,chunks:0,embedded:0,topic_counts:[],kinds:[],activity:[] };
export function pageHead(title: string, description: string) {
  return {meta:[{title:`${title} · NetworkIQ`},{name:'description',content:description},{property:'og:title',content:`${title} · NetworkIQ`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]};
}
export function initials(name: string) { return name.split(' ').filter(Boolean).slice(0,2).map(s=>s[0]).join('').toUpperCase() || 'N'; }
export function safeExternalUrl(url: string) { try { const u = new URL(url); return u.protocol === 'https:' ? u.href : undefined; } catch { return undefined; } }
export function matchingPeople(people: Person[], goal: string) {
  const words=goal.toLowerCase().split(/[^a-z0-9+#.]+/).filter(w=>w.length>2);
  return people.map(person=>({person,evidence:[person.role,person.company,person.headline,...person.topics].filter(v=>words.some(w=>v.toLowerCase().includes(w)))})).filter(p=>p.evidence.length>0).sort((a,b)=>b.evidence.length-a.evidence.length);
}