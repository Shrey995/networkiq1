/** Facts counted from the unlocked archive, on the device. No scores, intent or predictions. */
import type { Evidence } from "./vault-model";
import { seniorityOf, type Seniority } from "./playbooks";

const INTERACTIONS = new Set(["messages", "comments", "invitations", "reactions"]);
const DAY = 86_400_000;

export type PersonSummary = {
  id: string;
  name: string;
  company: string;
  role: string;
  connectedOn: string | null;
  interactions: number;
  lastContact: string | null;
  seniority: Seniority;
  topics: string[];
};

const nameKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

const later = (a: string | null, b: string | null) => ((a ?? "") >= (b ?? "") ? a : b);

/** Connections, matched by exact name to interaction records that name them as author. */
export function summarizePeople(records: Evidence[]): PersonSummary[] {
  const activity = new Map<string, { count: number; last: string | null }>();
  for (const r of records) {
    if (!INTERACTIONS.has(r.kind) || !r.person) continue;
    const key = nameKey(r.person);
    const entry = activity.get(key) ?? { count: 0, last: null };
    entry.count++;
    entry.last = later(entry.last, r.date);
    activity.set(key, entry);
  }
  return records
    .filter((r) => r.kind === "connections")
    .map((r) => {
      const found = activity.get(nameKey(r.person || r.title));
      return {
        id: r.id,
        name: r.title,
        company: r.company,
        role: r.role,
        connectedOn: r.date,
        interactions: found?.count ?? 0,
        lastContact: found?.last ?? null,
        seniority: seniorityOf(r.role),
        topics: r.topics,
      };
    });
}

/** People who appear in interactions, but not within the last `days`. */
export function quietContacts(people: PersonSummary[], now: number, days = 180, limit = 5) {
  return people
    .filter((p) => p.lastContact && now - Date.parse(p.lastContact) > days * DAY)
    .sort((a, b) => b.interactions - a.interactions || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export function topValues(records: Evidence[], field: "company" | "role", limit = 6) {
  const counts = new Map<string, number>();
  for (const r of records) {
    const value = r[field].trim();
    if (r.kind === "connections" && value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit);
}

/** Records per month for the 12 months ending at the newest dated archive record. */
export function monthlyActivity(records: Evidence[], months = 12) {
  const dates = records
    .filter((r) => r.kind !== "resume" && r.date)
    .map((r) => (r.date as string).slice(0, 7));
  const newest = dates.reduce((a, b) => (b > a ? b : a), "");
  if (!newest) return [];
  const [year = 0, month = 1] = newest.split("-").map(Number);
  const buckets = Array.from({ length: months }, (_, i) => {
    const date = new Date(Date.UTC(year, month - months + i, 1));
    return { month: date.toISOString().slice(0, 7), count: 0 };
  });
  const byMonth = new Map(buckets.map((b) => [b.month, b]));
  for (const d of dates) {
    const bucket = byMonth.get(d);
    if (bucket) bucket.count++;
  }
  return buckets;
}

export function formatDate(date: string | null) {
  if (!date || Number.isNaN(Date.parse(date))) return "No date";
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function initialsOf(name: string) {
  const letters = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0] ?? "");
  return letters.join("").toUpperCase() || "N";
}

export const companyKey = (company: string) => company.trim().toLowerCase();

/** Companies by number of connections. Spellings that differ only in case are one company. */
export function companyCounts(people: PersonSummary[], limit = 12) {
  const groups = new Map<string, { names: Map<string, number>; count: number; interacted: number }>();
  for (const p of people) {
    const name = p.company.trim();
    if (!name) continue;
    const group = groups.get(companyKey(name)) ?? { names: new Map(), count: 0, interacted: 0 };
    group.names.set(name, (group.names.get(name) ?? 0) + 1);
    group.count++;
    if (p.interactions) group.interacted++;
    groups.set(companyKey(name), group);
  }
  return [...groups.values()]
    .map((g) => ({ company: [...g.names].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] ?? "", count: g.count, interacted: g.interacted }))
    .sort((a, b) => b.count - a.count || a.company.localeCompare(b.company))
    .slice(0, limit);
}

/** Other connections at the same company (exact, case-insensitive match). */
export function coworkers(people: PersonSummary[], person: Pick<PersonSummary, "id" | "company">) {
  const company = companyKey(person.company);
  if (!company) return [];
  return people
    .filter((p) => p.id !== person.id && companyKey(p.company) === company)
    .sort((a, b) => (b.lastContact ?? "").localeCompare(a.lastContact ?? "") || a.name.localeCompare(b.name));
}

export type PersonSort = "recent" | "interactions" | "connected" | "name";

export const PERSON_SORTS: Record<PersonSort, { label: string; compare: (a: PersonSummary, b: PersonSummary) => number }> = {
  recent: { label: "Recent contact", compare: (a, b) => (b.lastContact ?? "").localeCompare(a.lastContact ?? "") || a.name.localeCompare(b.name) },
  interactions: { label: "Most interactions", compare: (a, b) => b.interactions - a.interactions || a.name.localeCompare(b.name) },
  connected: { label: "Recently connected", compare: (a, b) => (b.connectedOn ?? "").localeCompare(a.connectedOn ?? "") },
  name: { label: "Name", compare: (a, b) => a.name.localeCompare(b.name) },
};
