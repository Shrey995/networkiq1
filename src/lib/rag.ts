/**
 * On-device retrieval (BM25 over passages) for the unlocked vault.
 * Nothing here uses the network, so archive text stays on the device until the user approves it.
 */
import type { Evidence } from "./vault-model";

const CHUNK = 900;
const OVERLAP = 150;
const K1 = 1.2;
const B = 0.75;

const STOP = new Set(
  (
    "a an and are as at be been but by can could did do does for from had has have how i in is it its me my of on or our " +
    "should that the their them there these they this to was we were what when where which who whom why will with would you your " +
    "about any all archive archived evidence find list show tell summarize mention mentions mentioned most network records record likely strongest"
  ).split(" "),
);

const KINDS: [RegExp, string[]][] = [
  [/\bconnections?\b/i, ["connections"]],
  [/\b(messages?|interactions?|conversations?)\b/i, ["messages", "comments", "invitations", "reactions"]],
  [/\bcomments?\b/i, ["comments"]],
  [/\b(posts?|shares?)\b/i, ["posts"]],
  [/\b(resumes?|cv|experience|career)\b/i, ["resume", "employment", "profile"]],
];

const SYNONYMS = [
  ["invest", "investor", "investment", "venture", "vc", "angel"],
  ["hire", "hiring", "recruit", "recruiter", "recruitment", "talent"],
  ["ai", "llm", "ml"],
  ["founder", "cofounder", "startup", "entrepreneur"],
];

function stem(word: string) {
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

export function tokenize(text: string): string[] {
  const words = text.toLowerCase().match(/\.net\b|[a-z0-9]+(?:\.[a-z0-9]+)*[+#]*/g) ?? [];
  return words.filter((w) => !STOP.has(w)).map(stem);
}

export function chunk(text: string, size = CHUNK, overlap = OVERLAP): string[] {
  const parts: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + size, text.length);
    if (end < text.length) {
      const space = text.lastIndexOf(" ", end);
      if (space > start + size / 2) end = space;
    }
    parts.push(text.slice(start, end).trim());
    if (end === text.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return parts.filter(Boolean);
}

type Passage = { record: Evidence; order: number; text: string; terms: Map<string, number>; length: number };
type Index = { passages: Passage[]; frequency: Map<string, number>; average: number };

const cache = new WeakMap<Evidence[], Index>();

function buildIndex(records: Evidence[]): Index {
  const cached = cache.get(records);
  if (cached) return cached;
  const passages: Passage[] = [];
  const frequency = new Map<string, number>();
  let total = 0;
  for (const record of records) {
    const header = `${record.title} ${record.person} ${record.role} ${record.company} ${record.topics.join(" ")}`;
    chunk(record.content).forEach((text, order) => {
      const tokens = tokenize(`${header} ${text}`);
      const terms = new Map<string, number>();
      for (const t of tokens) terms.set(t, (terms.get(t) ?? 0) + 1);
      for (const t of terms.keys()) frequency.set(t, (frequency.get(t) ?? 0) + 1);
      total += tokens.length;
      passages.push({ record, order, text, terms, length: tokens.length });
    });
  }
  const index = { passages, frequency, average: total / Math.max(passages.length, 1) || 1 };
  cache.set(records, index);
  return index;
}

function weightedQuery(query: string): Map<string, number> {
  const kindWords = /^(connection|message|interaction|conversation|comment|post|share|resume|cv)$/;
  const weights = new Map<string, number>();
  for (const term of tokenize(query)) if (!kindWords.test(term)) weights.set(term, 1);
  for (const group of SYNONYMS) {
    const stems = group.map(stem);
    if (stems.some((t) => weights.has(t)))
      for (const t of stems) if (!weights.has(t)) weights.set(t, 0.4);
  }
  return weights;
}

const newest = (a: Evidence, b: Evidence) => (b.date ?? "").localeCompare(a.date ?? "");

export function retrieveEvidence(
  records: Evidence[],
  query: string,
  { limit = 12, maxChars = 6000 }: { limit?: number; maxChars?: number } = {},
): Evidence[] {
  const clip = (r: Evidence, content = r.content): Evidence => ({ ...r, content: content.slice(0, maxChars) });
  const kinds = new Set(KINDS.flatMap(([rule, list]) => (rule.test(query) ? list : [])));
  const weights = weightedQuery(query);

  // Broad questions have no search terms of their own: sample by kind or recorded topics.
  const overview = /\b(topics?|patterns?|interests?|overview|recurring)\b/i.test(query);
  const fallback = () =>
    records
      .filter((r) => (kinds.size ? kinds.has(r.kind) : overview && r.topics.length > 0))
      .sort((a, b) => b.topics.length - a.topics.length || newest(a, b))
      .slice(0, limit)
      .map((r) => clip(r));
  if (!weights.size) return fallback();

  const { passages, frequency, average } = buildIndex(records);
  const hits = new Map<string, { record: Evidence; best: number; parts: { order: number; text: string; score: number }[] }>();
  for (const p of passages) {
    let score = 0;
    for (const [term, weight] of weights) {
      const tf = p.terms.get(term);
      if (!tf) continue;
      const df = frequency.get(term) ?? 0;
      const idf = Math.log(1 + (passages.length - df + 0.5) / (df + 0.5));
      score += (weight * idf * tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * p.length) / average));
    }
    if (!score) continue;
    if (kinds.has(p.record.kind)) score *= 1.5;
    const hit = hits.get(p.record.id) ?? { record: p.record, best: 0, parts: [] };
    hit.best = Math.max(hit.best, score);
    hit.parts.push({ order: p.order, text: p.text, score });
    hits.set(p.record.id, hit);
  }
  const ranked = [...hits.values()].sort((a, b) => b.best - a.best || newest(a.record, b.record));
  const top = ranked[0]?.best;
  if (top === undefined) return overview ? fallback() : [];
  return ranked
    .filter((h) => h.best >= top * 0.2)
    .slice(0, limit)
    .map((h) => {
      const passage = h.parts
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .sort((a, b) => a.order - b.order)
        .map((x) => x.text)
        .join("\n…\n");
      return clip(h.record, passage);
    });
}
