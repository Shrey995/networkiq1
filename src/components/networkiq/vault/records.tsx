import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { FolderPlus, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { type Evidence, matchEvidence } from "@/lib/vault-model";
import { formatDate, initialsOf } from "@/lib/insights";
import { useVault } from "./context";

const PAGE = 30;

export function EvidenceList({ records, initialQuery = "", search = true }: { records: Evidence[]; initialQuery?: string; search?: boolean }) {
  const [query, setQuery] = useState(initialQuery);
  const [kind, setKind] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const v = useVault();
  useEffect(() => {
    setQuery(initialQuery);
    setLimit(PAGE);
  }, [initialQuery]);

  const matched = search ? matchEvidence(records, query) : records;
  const kinds = search ? [...new Set(records.map((r) => r.kind))].sort() : [];
  const activeKind = kinds.includes(kind) ? kind : "";
  const filtered = activeKind ? matched.filter((r) => r.kind === activeKind) : matched;

  async function add(id: string, collectionId: string) {
    if (!v.data) return;
    try {
      await v.save({
        ...v.data,
        collections: v.data.collections.map((c) => (c.id === collectionId ? { ...c, items: [...new Set([...c.items, id])] } : c)),
      });
      toast.success("Saved to encrypted collection");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed.");
    }
  }

  return (
    <div className="niq-stack">
      {search && (
        <div className="niq-toolbar">
          <label className="niq-ask niq-compact">
            <Search size={16} />
            <input aria-label="Search archive evidence" placeholder="Search names, topics, roles or companies" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} />
          </label>
          {kinds.length > 1 && (
            <div className="niq-chips">
              {["", ...kinds].map((k) => (
                <button type="button" className="niq-chip" key={k || "all"} aria-pressed={activeKind === k} onClick={() => { setKind(k); setLimit(PAGE); }}>
                  {k || "all"}
                </button>
              ))}
            </div>
          )}
          <p className="niq-muted">{filtered.length.toLocaleString()} matching records</p>
        </div>
      )}
      <div className="niq-grid">
        {filtered.slice(0, limit).map((r) => (
          <article className="panel niq-record" key={r.id}>
            <div className="niq-row">
              <span className="niq-avatar">{initialsOf(r.title)}</span>
              <span className="niq-grow">
                <Link className="niq-link" to={r.kind === "connections" ? "/person/$id" : "/document/$id"} params={{ id: r.id }}>
                  {r.title || "Archive record"}
                </Link>
                <small>{[r.role, r.company].filter(Boolean).join(" · ") || r.file}</small>
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon" variant="ghost" disabled={v.saving} title="Save to collection" aria-label="Save to collection">
                    <FolderPlus className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {v.data?.collections.length ? (
                    v.data.collections.map((c) => (
                      <DropdownMenuItem key={c.id} onSelect={() => void add(r.id, c.id)}>{c.name}</DropdownMenuItem>
                    ))
                  ) : (
                    <DropdownMenuItem asChild><Link to="/collections">Create a collection</Link></DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <p className="niq-snippet">{r.content.slice(0, 220)}</p>
            <div className="niq-foot"><span className="pill">{r.kind}</span><span>{formatDate(r.date)}</span></div>
          </article>
        ))}
      </div>
      {!filtered.length && <p className="niq-muted">No evidence found in your imported records.</p>}
      {limit < filtered.length && <Button variant="outline" onClick={() => setLimit((n) => n + PAGE)}>Show more</Button>}
    </div>
  );
}
