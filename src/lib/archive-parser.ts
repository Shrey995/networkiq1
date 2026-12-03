import Papa from 'papaparse';
import { unzipSync, strFromU8 } from 'fflate';

export const ARCHIVE_LIMITS = { upload:25*1024*1024, expanded:100*1024*1024, files:200, records:50000, recordLength:100000 };
export type ParsedRecord = { kind:string; name:string; company:string; role:string; headline:string; location:string; url:string; person:string; content:string; date:string|null; topics:string[]; raw:Record<string,string>; source_file:string };
const topicRules: [string,RegExp][] = [ ['AI Engineering',/\b(ai|artificial intelligence|llm|machine learning)\b/i],['RAG',/\b(rag|retrieval.augmented)\b/i],['Vector Databases',/\b(vector|embeddings?|pinecone|pgvector)\b/i],['Software Architecture',/\b(architecture|microservices|system design)\b/i],['Cybersecurity',/\b(security|cybersecurity|zero trust)\b/i],['Web Development',/\b(react|node\.?js|typescript|javascript|full.stack)\b/i],['.NET',/\.net|\bc#\b/i],['Product Management',/\b(product manager|product management|product strategy)\b/i],['Leadership',/\b(leadership|engineering manager|cto|vp of)\b/i],['Startups',/\b(founder|startup|entrepreneur)\b/i],['Recruiting',/\b(recruiter|recruiting|talent acquisition)\b/i],['Data Science',/\b(data science|data scientist|analytics|python)\b/i] ];
export function extractTopics(text:string) { return topicRules.filter(([,r])=>r.test(text)).map(([t])=>t); }
export function normalizeDate(value:string):string|null { if(!value.trim()) return null; const date=new Date(value); return Number.isNaN(date.getTime())?null:date.toISOString(); }
export function datasetKind(filename:string) { const s=filename.toLowerCase(); for(const kind of ['connections','messages','invitations','comments','reactions','posts','saved','profile','employment','company']) if(s.includes(kind)||s.includes(kind.replace(/s$/,''))) return kind; if(s.includes('share')) return 'posts'; return 'activity'; }
export function validateFilename(name:string) { if(name.includes('\\')||name.startsWith('/')||name.split('/').includes('..')||/^[a-z]:/i.test(name)) throw new Error('Unsafe archive file path.'); }
export function chunkText(text:string,size=1800,overlap=180) { const result:string[]=[]; for(let i=0;i<text.length;i+=size-overlap) result.push(text.slice(i,i+size)); return result; }
function normalize(raw:Record<string,string>,filename:string):ParsedRecord|null {
  const keys=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k.toLowerCase().replace(/[^a-z0-9]/g,''),v.trim()]));
  const field=(...names:string[])=>names.map(n=>keys[n]).find(Boolean)||'';
  const kind=datasetKind(filename);
  const name=field('fullname','name')||[field('firstname'),field('lastname')].filter(Boolean).join(' ');
  const company=field('company','companyname','employer'); const role=field('position','jobtitle','title');
  const content=field('content','message','body','text','comment','sharecommentary','description','savedcontent')||Object.entries(raw).filter(([,v])=>v).map(([k,v])=>`${k}: ${v}`).join('\n');
  if(!content|| (kind==='connections'&&!name)) return null;
  if(content.length>ARCHIVE_LIMITS.recordLength) throw new Error('A record exceeds the supported content length.');
  return {kind,name,company,role,headline:field('headline'),location:field('location','city'),url:field('url','profileurl','linkedinurl'),person:field('from','sender','participant','author')||name,content,date:normalizeDate(field('connectedon','date','createdat','sentat','timestamp')),topics:extractTopics(content),raw,source_file:filename};
}
export function parseDataset(text:string,name:string) {
  let rows:Record<string,unknown>[]; const errors:string[]=[];
  if(name.toLowerCase().endsWith('.json')) { const value:unknown=JSON.parse(text); if(Array.isArray(value)) rows=value.filter((r):r is Record<string,unknown>=>typeof r==='object'&&r!==null&&!Array.isArray(r)); else if(value&&typeof value==='object') { const arrays=Object.values(value).filter(Array.isArray); rows=arrays.length?arrays.flat().filter((r):r is Record<string,unknown>=>typeof r==='object'&&r!==null):[value as Record<string,unknown>]; } else throw new Error('JSON must contain records.'); }
  else { const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/); const header=lines.findIndex(l=>{const fields=Papa.parse<string[]>(l).data[0]??[];return fields.length>=2&&fields.some(f=>/^(first name|last name|from|date|content|name|id|title|company|conversation id|sender|profile url)$/i.test(f.trim()));}); const parsed=Papa.parse<Record<string,unknown>>(lines.slice(Math.max(0,header)).join('\n'),{header:true,skipEmptyLines:'greedy',transformHeader:h=>h.trim()}); rows=parsed.data; errors.push(...parsed.errors.slice(0,10).map(e=>`${name}: ${e.message}`)); }
  if(rows.length>ARCHIVE_LIMITS.records) throw new Error('Too many archive records.');
  const records:ParsedRecord[]=[]; let skipped=0;
  for(const row of rows) { const raw=Object.fromEntries(Object.entries(row).map(([k,v])=>[k,typeof v==='string'?v:JSON.stringify(v??'')])); const r=normalize(raw,name); if(r)records.push(r);else skipped++; }
  return {records,skipped,errors};
}
export function parseArchive(bytes:Uint8Array,name:string) {
  if(bytes.length>ARCHIVE_LIMITS.upload)throw new Error('Uploads are limited to 25 MB.');
  const files:Record<string,Uint8Array>={};
  if(name.toLowerCase().endsWith('.zip')) { if(bytes[0]!==0x50||bytes[1]!==0x4b)throw new Error('Invalid ZIP file.'); let expanded=0,count=0; Object.assign(files,unzipSync(bytes,{filter:file=>{validateFilename(file.name);count++;expanded+=file.originalSize;if(count>ARCHIVE_LIMITS.files||expanded>ARCHIVE_LIMITS.expanded)throw new Error('Archive exceeds safe extraction limits.');return /\.(csv|json)$/i.test(file.name)&&!file.name.startsWith('__MACOSX/');}})); }
  else if(/\.(csv|json)$/i.test(name))files[name]=bytes; else throw new Error('Choose a ZIP, CSV or JSON file.');
  const records:ParsedRecord[]=[];const detected:{name:string;dataset:string;records:number}[]=[];const errors:string[]=[];let skipped=0;
  for(const [filename,content]of Object.entries(files)){validateFilename(filename);try{const result=parseDataset(strFromU8(content),filename);records.push(...result.records);skipped+=result.skipped;errors.push(...result.errors);detected.push({name:filename,dataset:datasetKind(filename),records:result.records.length});}catch(e){errors.push(`${filename}: ${e instanceof Error?e.message:'Could not parse file'}`);}if(records.length>ARCHIVE_LIMITS.records)throw new Error('Archive exceeds 50,000 records.');}
  if(!records.length)throw new Error(errors.join('\n')||'No supported records found in this archive.');
  return {records,files:detected,errors,skipped};
}
export async function contentHash(text:string|Uint8Array) { const bytes=typeof text==='string'?new TextEncoder().encode(text):new Uint8Array(text); const hash=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join(''); }