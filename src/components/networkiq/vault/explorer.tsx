import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Building2, FolderPlus, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { companyCounts, companyKey, formatDate, initialsOf, PERSON_SORTS, summarizePeople, type PersonSort, type PersonSummary } from "@/lib/insights";
import { SENIORITY, type Seniority } from "@/lib/playbooks";
import { retrieveEvidence } from "@/lib/rag";
import { requireSafeRequest } from "@/lib/usage-policy";
import { useVault } from "./context";
import { useFocus } from "./use-focus";

export type ExplorerMode = "people" | "leads" | "talent";

const COPY: Record<ExplorerMode, { title: string; intro: string; placeholder: string; shortlist: string; sort: PersonSort; note: string }> = {
  people: {
    title: "People",
    intro: "Everyone in your imported connections, with what your archive says about them.",
    placeholder: "Name, role, company or topic",
    shortlist: "Shortlist",
    sort: "interactions",
    note: "Interactions are matched by exact name, so check the original records.",
  },
  leads: {
    title: "Lead research",
    intro: "Pick a company or a kind of role and see who you already know, and when you last spoke.",
    placeholder: "A company, role or topic you are researching",
    shortlist: "Lead research",
    sort: "recent",
    note: "Matches are from your own authorised archive. They are not verified leads, buying intent or permission to contact. No scraping, enrichment or automated outreach.",
  },
  talent: {
    title: "Talent search",
    intro: "Search the people and conversations in your own archive by role, skill and seniority.",
    placeholder: "A role, skill or technology, such as data engineer or Python",
    shortlist: "Talent shortlist",
    sort: "recent",
    note: "Seniority is read from job titles only. No suitability scores, and availability is unknown. Check the source before reaching out.",
  },
};

const PAGE = 48;

export function Explorer({ mode }: { mode: ExplorerMode }) {
  const v = useVault();
  const focus = useFocus();
  const copy = COPY[mode];
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [seniority, setSeniority] = useState<Seniority | "">("");
  const [company, setCompany] = useState("");
  const [sort, setSort] = useState<PersonSort | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const records = useMemo(() => v.data?.records ?? [], [v.data?.records]);
  const connections = useMemo(() => records.filter((r) => r.kind === "connections"), [records]);
  const people = useMemo(() => summarizePeople(records), [records]);
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);

  const searching = query.trim().length > 1;
  const base = useMemo(() => {
    if (!searching) return people;
    const ranked = retrieveEvidence(connections, query, { limit: 3000, maxChars: 120 });
    return ranked.flatMap((r) => byId.get(r.id) ?? []);
  }, [searching, query, people, connections, byId]);

  const matches = (p: PersonSummary, skip?: "seniority" | "company") =>
    (skip === "seniority" || !seniority || p.seniority === seniority) && (skip === "company" || !company || companyKey(p.company) === companyKey(company));
  const shown = useMemo(() => {
    const list = base.filter((p) => matches(p));
    const order = sort ?? (searching ? null : copy.sort);
    return order ? [...list].sort(PERSON_SORTS[order].compare) : list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, seniority, company, sort, searching, copy.sort]);

  const seniorityCounts = SENIORITY.map((label) => ({ label, count: base.filter((p) => matches(p, "seniority") && p.seniority === label).length })).filter((s) => s.count > 0);
  const companies = companyCounts(base.filter((p) => matches(p, "company")), 10);
  const withHistory = shown.filter((p) => p.interactions > 0).length;

  function changeQuery(value: string) {
    try {
      requireSafeRequest(value);
      setError("");
    } catch {
      setError("This search is not allowed. See the safe-use rules.");
      return;
    }
    setQuery(value);
    setLimit(PAGE);
  }

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  async function saveTo(collectionId: string | null) {
    if (!v.data || !selected.size || v.saving) return;
    const ids = [...selected];
    try {
      let collections = v.data.collections;
      let target = collectionId ?? collections.find((c) => c.name === copy.shortlist)?.id ?? null;
      if (!target) {
        target = crypto.randomUUID();
        collections = [...collections, { id: target, name: copy.shortlist, description: "", items: [] }];
      }
      const id = target;
      await v.save({ ...v.data, collections: collections.map((c) => (c.id === id ? { ...c, items: [...new Set([...c.items, ...ids])] } : c)) });
      toast.success(`${ids.length} saved to an encrypted collection`);
      setSelected(new Set());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save to the collection.");
    }
  }

  if (!people.length) {
    return (
      <div className="niq-stack">
        <h1 className="niq-heading">{copy.title}</h1>
        <section className="panel niq-onboard">
          <h2>No connections imported yet</h2>
          <p className="niq-muted">Import the Connections file from your LinkedIn data export. It is read and encrypted on this device.</p>
          <div className="niq-actions">
            <Button asChild><Link to="/linkedin-export-guide">How to export from LinkedIn</Link></Button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="niq-stack">
      <div>
        <h1 className="niq-heading">{copy.title}</h1>
        <p className="niq-muted">{copy.intro}</p>
      </div>

      <div className="niq-toolbar">
        <label className="niq-ask niq-compact">
          <Search size={16} />
          <input aria-label={`Search ${copy.title.toLowerCase()}`} placeholder={copy.placeholder} value={query} onChange={(e) => changeQuery(e.target.value)} />
          {query && <button type="button" className="niq-clear" aria-label="Clear search" onClick={() => changeQuery("")}><X size={14} /></button>}
        </label>
        {error && <p role="alert" className="niq-error">{error} <Link to="/safety">Safe-use rules</Link></p>}
        <div className="niq-chips" aria-label="Shortcuts">
          {focus ? (
            focus.lenses.map((l) => (
              <button type="button" key={l.label} className="niq-chip" aria-pressed={query === l.query} onClick={() => changeQuery(query === l.query ? "" : l.query)}>
                {l.label}
              </button>
            ))
          ) : (
            <span className="niq-muted">Choose your focus on the <Link to="/" className="niq-inline">Overview</Link> for tailored shortcuts.</span>
          )}
        </div>
      </div>

      <div className="niq-filters">
        <div>
          <p className="niq-label">Seniority</p>
          <div className="niq-chips">
            <button type="button" className="niq-chip" aria-pressed={!seniority} onClick={() => setSeniority("")}>All</button>
            {seniorityCounts.map((s) => (
              <button type="button" key={s.label} className="niq-chip" aria-pressed={seniority === s.label} onClick={() => { setSeniority(seniority === s.label ? "" : s.label); setLimit(PAGE); }}>
                {s.label} <b>{s.count}</b>
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="niq-label">{mode === "leads" ? "Companies where you know people" : "Companies"}</p>
          <div className="niq-chips">
            <button type="button" className="niq-chip" aria-pressed={!company} onClick={() => setCompany("")}>All</button>
            {companies.map((c) => (
              <button type="button" key={c.company} className="niq-chip" aria-pressed={company === c.company} onClick={() => { setCompany(company === c.company ? "" : c.company); setLimit(PAGE); }}>
                {c.company} <b>{c.count}</b>
              </button>
            ))}
          </div>
        </div>
      </div>

      {company && (
        <section className="panel niq-company">
          <span className="icon-tile tone-purple"><Building2 size={18} /></span>
          <div className="niq-grow">
            <b>Who you know at {company}</b>
            <small>{shown.length} connection{shown.length === 1 ? "" : "s"}{withHistory ? ` · ${withHistory} with interactions in your archive` : ""}. Sorted by recent contact unless you change it.</small>
          </div>
          <Button variant="outline" size="sm" onClick={() => setCompany("")}>Clear</Button>
        </section>
      )}

      <div className="niq-listhead">
        <p className="niq-muted" role="status">{shown.length.toLocaleString()} {shown.length === 1 ? "person" : "people"}{searching ? " matching your search" : ""}</p>
        <label className="niq-sort">
          <span className="niq-label">Sort</span>
          <select aria-label="Sort people" value={sort ?? (searching ? "relevance" : copy.sort)} onChange={(e) => setSort(e.target.value === "relevance" ? null : (e.target.value as PersonSort))}>
            {searching && <option value="relevance">Best match</option>}
            {(Object.keys(PERSON_SORTS) as PersonSort[]).map((k) => <option key={k} value={k}>{PERSON_SORTS[k].label}</option>)}
          </select>
        </label>
      </div>

      <div className="niq-grid">
        {shown.slice(0, limit).map((p) => (
          <article key={p.id} className={`panel niq-person${selected.has(p.id) ? " is-selected" : ""}`}>
            <label className="niq-check">
              <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} aria-label={`Select ${p.name}`} />
            </label>
            <Link to="/person/$id" params={{ id: p.id }} className="niq-row">
              <span className="niq-avatar">{initialsOf(p.name)}</span>
              <span className="niq-grow"><b>{p.name}</b><small>{p.role || "Role not recorded"}</small></span>
            </Link>
            <span className="niq-muted">{p.company || "Company not recorded"}</span>
            <span className="niq-foot">
              {p.seniority !== "Not recorded" ? <span className="pill">{p.seniority}</span> : <span />}
              <span>{p.interactions ? `${p.interactions} item${p.interactions === 1 ? "" : "s"} · last ${formatDate(p.lastContact)}` : p.connectedOn ? `Connected ${formatDate(p.connectedOn)}` : "No dates recorded"}</span>
            </span>
          </article>
        ))}
      </div>
      {!shown.length && <p className="niq-muted">No one matches. Try fewer words, a different company, or clear the filters.</p>}
      {limit < shown.length && <Button variant="outline" onClick={() => setLimit((n) => n + PAGE)}>Show more</Button>}

      <p className="niq-note">{copy.note} <Link to="/safety" className="niq-inline">LinkedIn and safe-use rules</Link></p>

      {selected.size > 0 && (
        <div className="niq-bar" role="region" aria-label="Selection">
          <b>{selected.size} selected</b>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button disabled={v.saving}><FolderPlus /> Save to collection</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {v.data?.collections.map((c) => <DropdownMenuItem key={c.id} onSelect={() => void saveTo(c.id)}>{c.name}</DropdownMenuItem>)}
              {!!v.data?.collections.length && <DropdownMenuSeparator />}
              <DropdownMenuItem onSelect={() => void saveTo(null)}>{v.data?.collections.some((c) => c.name === copy.shortlist) ? `Add to “${copy.shortlist}”` : `New collection “${copy.shortlist}”`}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
        </div>
      )}
    </div>
  );
}
