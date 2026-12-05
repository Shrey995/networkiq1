import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate, initialsOf, summarizePeople, type PersonSummary } from "@/lib/insights";
import { useVault } from "./context";

const SORTS = {
  active: { label: "Most interactions", compare: (a: PersonSummary, b: PersonSummary) => b.interactions - a.interactions || a.name.localeCompare(b.name) },
  recent: { label: "Recently connected", compare: (a: PersonSummary, b: PersonSummary) => (b.connectedOn ?? "").localeCompare(a.connectedOn ?? "") },
  name: { label: "Name", compare: (a: PersonSummary, b: PersonSummary) => a.name.localeCompare(b.name) },
};

export function PeopleDirectory() {
  const v = useVault();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<keyof typeof SORTS>("active");
  const [limit, setLimit] = useState(48);
  const people = useMemo(() => summarizePeople(v.data?.records ?? []), [v.data?.records]);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = people
    .filter((p) => words.every((w) => `${p.name} ${p.role} ${p.company}`.toLowerCase().includes(w)))
    .sort(SORTS[sort].compare);

  return (
    <div className="niq-stack">
      <div>
        <h1 className="niq-heading">People</h1>
        <p className="niq-muted">{shown.length.toLocaleString()} connections · interactions are matched by name, so check the original records.</p>
      </div>
      <div className="niq-toolbar">
        <label className="niq-ask niq-compact">
          <Search size={16} />
          <input aria-label="Search people" placeholder="Name, role or company" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(48); }} />
        </label>
        <div className="niq-chips">
          {(Object.keys(SORTS) as (keyof typeof SORTS)[]).map((key) => (
            <button type="button" key={key} className="niq-chip" aria-pressed={sort === key} onClick={() => setSort(key)}>
              {SORTS[key].label}
            </button>
          ))}
        </div>
      </div>
      <div className="niq-grid">
        {shown.slice(0, limit).map((p) => (
          <Link to="/person/$id" params={{ id: p.id }} className="panel niq-record" key={p.id}>
            <span className="niq-row">
              <span className="niq-avatar">{initialsOf(p.name)}</span>
              <span className="niq-grow"><b>{p.name}</b><small>{p.role || "Role not recorded"}</small></span>
            </span>
            <span className="niq-muted">{p.company || "Company not recorded"}</span>
            <span className="niq-foot">
              <span>{p.interactions ? `${p.interactions} items · last ${formatDate(p.lastContact)}` : "No matched interactions"}</span>
            </span>
          </Link>
        ))}
      </div>
      {!shown.length && <p className="niq-muted">No people found. Import your connections or change the search.</p>}
      {limit < shown.length && <Button variant="outline" onClick={() => setLimit((n) => n + 48)}>Show more</Button>}
    </div>
  );
}
