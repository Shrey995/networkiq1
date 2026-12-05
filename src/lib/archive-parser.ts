import Papa from 'papaparse';
import { unzipSync, strFromU8 } from 'fflate';

export const ARCHIVE_LIMITS = { upload:25*1024*1024, expanded:100*1024*1024, files:200, records:50000, recordLength:100000 };
export type ParsedRecord = { kind:string; name:string; company:string; role:string; headline:string; location:string; url:string; person:string; content:string; date:string|null; topics:string[]; raw:Record<string,string>; source_file:string };
const topicRules: [string,RegExp][] = [ ['AI Engineering',/\b(ai|artificial intelligence|llm|machine learning)\b/i],['RAG',/\b(rag|retrieval.augmented)\b/i],['Vector Databases',/\b(vector|embeddings?|pinecone|pgvector)\b/i],['Software Architecture',/\b(architecture|microservices|system design)\b/i],['Cybersecurity',/\b(security|cybersecurity|zero trust)\b/i],['Web Development',/\b(react|node\.?js|typescript|javascript|full.stack)\b/i],['.NET',/\.net|\bc#\b/i],['Product Management',/\b(product manager|product management|product strategy)\b/i],['Leadership',/\b(leadership|engineering manager|cto|vp of)\b/i],['Startups',/\b(founder|startup|entrepreneur)\b/i],['Recruiting',/\b(recruiter|recruiting|talent acquisition)\b/i],['Data Science',/\b(data science|data scientist|analytics|python)\b/i] ];
export function extractTopics(text:string) { return topicRules.filter(([,r])=>r.test(text)).map(([t])=>t); }
export function normalizeDate(value:string):string|null { if(!value.trim()) return null; const date=new Date(value); return Number.isNaN(date.getTime())?null:date.toISOString(); }
export function datasetKind(filename: string) {
  const s = (filename.split("/").at(-1) ?? filename).toLowerCase();
  if (s.includes("position")) return "employment";
  if (s.includes("education") || s.includes("skill")) return "profile";
  for (const kind of ["connections","messages","invitations","comments","reactions","posts","saved","profile","employment","company"])
    if (s.includes(kind) || s.includes(kind.replace(/s$/, ""))) return kind;
  if (s.includes("share")) return "posts";
  return "activity";
}
export function validateFilename(name:string) { if(name.includes('\\')||name.startsWith('/')||name.split('/').includes('..')||/^[a-z]:/i.test(name)) throw new Error('Unsafe archive file path.'); }
export function chunkText(text:string,size=1800,overlap=180) { const result:string[]=[]; for(let i=0;i<text.length;i+=size-overlap) result.push(text.slice(i,i+size)); return result; }
function normalize(raw: Record<string, string>, filename: string): ParsedRecord | null {
  const keys = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k.toLowerCase().replace(/[^a-z0-9]/g, ""), v.trim()]),
  );
  const field = (...names: string[]) => names.map((n) => keys[n]).find(Boolean) || "";
  const kind = datasetKind(filename);
  // Career files describe the account owner, and every column matters for resumes.
  const career = kind === "employment" || kind === "profile";
  const fullName = field("fullname", "name") || [field("firstname"), field("lastname")].filter(Boolean).join(" ");
  const company = field("company", "companyname", "employer");
  const role = field("position", "jobtitle", "title");
  const name = career ? [role, company].filter(Boolean).join(" · ") || fullName || field("schoolname") : fullName;
  const allFields = Object.entries(raw).filter(([, v]) => v.trim()).map(([k, v]) => `${k}: ${v}`).join("\n");
  const body = field("content","message","body","text","comment","sharecommentary","description","savedcontent");
  const content = career ? allFields : body || allFields;
  if (!content || (kind === "connections" && !name)) return null;
  return {
    kind, name, company, role,
    headline: field("headline"),
    location: field("location", "city"),
    url: field("url", "profileurl", "linkedinurl", "link"),
    person: career ? "" : field("from", "sender", "participant", "author") || name,
    content,
    date: normalizeDate(field("connectedon","date","createdat","sentat","timestamp","time","startedon")),
    topics: extractTopics(content),
    raw,
    source_file: filename,
  };
}

const HEADER = /^(first name|last name|from|date|content|name|id|title|company|company name|school name|conversation id|sender|profile url|link|message|time|search query)$/i;

function parseCsv(text: string, name: string) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const header = lines.findIndex((line) => {
    const fields = Papa.parse<string[]>(line).data[0] ?? [];
    return fields.length >= 2 && fields.some((f) => HEADER.test(f.trim()));
  });
  const body = lines.slice(Math.max(0, header)).join("\n");
  const attempt = (escapeChar: string) =>
    Papa.parse<Record<string, unknown>>(body, {
      header: true,
      skipEmptyLines: "greedy",
      escapeChar,
      transformHeader: (h) => h.trim(),
    });
  let parsed = attempt('"');
  const quoteErrors = (r: typeof parsed) => r.errors.filter((e) => e.type === "Quotes").length;
  // Some exports escape quotes with a backslash. Use that reading only if it is cleaner.
  if (quoteErrors(parsed)) {
    const retry = attempt("\\");
    if (retry.errors.length < parsed.errors.length) parsed = retry;
  }
  // Unquoted commas create extra cells: join them back onto the last column instead of losing them.
  const last = parsed.meta.fields?.at(-1);
  for (const row of parsed.data) {
    const extra = row["__parsed_extra"];
    if (last && Array.isArray(extra)) row[last] = [row[last], ...extra].join(",");
    delete row["__parsed_extra"];
  }
  const counts = new Map<string, number>();
  for (const e of parsed.errors) {
    if (e.code === "UndetectableDelimiter") continue; // normal for one-column files
    const reason =
      e.code === "TooManyFields" ? "extra commas (text rejoined)"
      : e.code === "TooFewFields" ? "missing columns"
      : "broken quotes (text may be merged)";
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  const warnings = [...counts].map(([reason, n]) => `${name}: ${n} row(s) with ${reason}`);
  return { rows: parsed.data, warnings };
}

function parseJson(text: string) {
  const value: unknown = JSON.parse(text.replace(/^\uFEFF/, ""));
  const isRow = (r: unknown): r is Record<string, unknown> =>
    typeof r === "object" && r !== null && !Array.isArray(r);
  if (Array.isArray(value)) return value.filter(isRow);
  if (!isRow(value)) throw new Error("JSON must contain records.");
  const arrays = Object.values(value).filter(Array.isArray);
  return arrays.length ? arrays.flat().filter(isRow) : [value];
}

export function parseDataset(text: string, name: string) {
  const { rows, warnings } = name.toLowerCase().endsWith(".json")
    ? { rows: parseJson(text), warnings: [] as string[] }
    : parseCsv(text, name);
  if (rows.length > ARCHIVE_LIMITS.records) throw new Error("Too many archive records.");
  const records: ParsedRecord[] = [];
  let skipped = 0;
  let oversized = 0;
  for (const row of rows) {
    const raw = Object.fromEntries(
      Object.entries(row).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v ?? "")]),
    );
    const record = normalize(raw, name);
    if (!record) skipped++;
    else if (record.content.length > ARCHIVE_LIMITS.recordLength) oversized++;
    else records.push(record);
  }
  if (oversized) warnings.push(`${name}: ${oversized} oversized record(s) skipped`);
  return { records, skipped: skipped + oversized, warnings };
}

export function parseArchive(bytes: Uint8Array, name: string) {
  if (bytes.length > ARCHIVE_LIMITS.upload) throw new Error("Uploads are limited to 25 MB.");
  const files: Record<string, Uint8Array> = {};
  if (name.toLowerCase().endsWith(".zip")) {
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error("Invalid ZIP file.");
    let expanded = 0;
    let count = 0;
    Object.assign(files, unzipSync(bytes, {
      filter: (file) => {
        validateFilename(file.name);
        count++;
        expanded += file.originalSize;
        if (count > ARCHIVE_LIMITS.files || expanded > ARCHIVE_LIMITS.expanded)
          throw new Error("Archive exceeds safe extraction limits.");
        return /\.(csv|json)$/i.test(file.name) && !file.name.startsWith("__MACOSX/");
      },
    }));
  } else if (/\.(csv|json)$/i.test(name)) files[name] = bytes;
  else throw new Error("Choose a ZIP, CSV or JSON file.");

  const records: ParsedRecord[] = [];
  const detected: { name: string; dataset: string; records: number }[] = [];
  const errors: string[] = []; // whole files that could not be read
  const warnings: string[] = []; // files that were read with row problems
  let skipped = 0;
  for (const [filename, content] of Object.entries(files)) {
    validateFilename(filename);
    try {
      const result = parseDataset(strFromU8(content), filename);
      for (const r of result.records) records.push(r);
      skipped += result.skipped;
      warnings.push(...result.warnings);
      detected.push({ name: filename, dataset: datasetKind(filename), records: result.records.length });
    } catch (e) {
      errors.push(`${filename}: ${e instanceof Error ? e.message : "Could not parse file"}`);
    }
    if (records.length > ARCHIVE_LIMITS.records) throw new Error("Archive exceeds 50,000 records.");
  }
  if (!records.length) throw new Error(errors.join("\n") || "No supported records found in this archive.");
  return { records, files: detected, errors, warnings, skipped };
}
export async function contentHash(text:string|Uint8Array) { const bytes=typeof text==='string'?new TextEncoder().encode(text):new Uint8Array(text); const hash=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join(''); }