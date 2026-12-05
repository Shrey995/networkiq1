/** Facts counted from the unlocked archive, on the device. No scores, intent or predictions. */
import type { Evidence } from "./vault-model";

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
