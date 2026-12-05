import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Building2, FileUser, MessagesSquare, Search, ShieldCheck, Sparkles, Upload, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { topicPatterns } from "@/lib/vault-model";
import { formatDate, initialsOf, monthlyActivity, quietContacts, summarizePeople, topValues } from "@/lib/insights";
import { useVault } from "./context";
import { EvidenceList } from "./records";
import { VaultImport } from "./import";

const SUGGESTIONS = [
  "Which connections mention angel investing or venture capital?",
  "Which archived roles mention recruiting or hiring?",
  "Find interactions about product management",
];

export function Dashboard() {
  const v = useVault();
  const navigate = useNavigate();
  const [importing, setImporting] = useState(false);
  const [question, setQuestion] = useState("");
  const records = useMemo(() => v.data?.records ?? [], [v.data?.records]);
  const view = useMemo(() => {
    const people = summarizePeople(records);
    return {
      people,
      topics: topicPatterns(records).slice(0, 6),
      companies: topValues(records, "company"),
      months: monthlyActivity(records),
      quiet: quietContacts(people, Date.now()),
      recent: [...records].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")).slice(0, 6),
    };
  }, [records]);

  const ask = (q: string) => void navigate({ to: "/ask", search: { q } });
  const peak = Math.max(1, ...view.months.map((m) => m.count));
  const stats = [
    { label: "Connections", value: view.people.length, icon: Users, tone: "tone-blue", to: "/people" },
    { label: "With interactions", value: view.people.filter((p) => p.interactions).length, icon: MessagesSquare, tone: "tone-green", to: "/interactions" },
    { label: "Companies", value: new Set(view.people.map((p) => p.company).filter(Boolean)).size, icon: Building2, tone: "tone-purple", to: "/leads" },
    { label: "Archive records", value: records.length, icon: FileUser, tone: "tone-amber", to: "/knowledge" },
  ] as const;

  return (
    <div className="niq-stack">
      <section className="niq-hero">
        <p className="niq-badge">
          <ShieldCheck size={14} /> Vault unlocked · analysed on this device
        </p>
        <h1>Who in your network can help next?</h1>
        <p className="niq-sub">Search your own archive. Every answer links back to the record behind it.</p>
        <form
          className="niq-ask"
          onSubmit={(e) => {
            e.preventDefault();
            if (question.trim().length > 1) ask(question.trim());
          }}
        >
          <Search size={18} />
          <input
            aria-label="Ask your archive"
            placeholder="Try a role, company or topic…"
            maxLength={1000}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <Button type="submit" disabled={question.trim().length < 2}>
            <Sparkles /> Ask
          </Button>
        </form>
        <div className="niq-chips">
          {SUGGESTIONS.map((s) => (
            <button type="button" className="niq-chip" key={s} onClick={() => ask(s)}>
              {s}
            </button>
          ))}
        </div>
      </section>

      {!records.length ? (
        <section className="panel niq-onboard">
          <h2>Bring in your archive</h2>
          <ol>
            <li><b>1</b><span>Request a copy of your data from LinkedIn, or find a past resume.</span></li>
            <li><b>2</b><span>Import the ZIP, CSV or PDF. It is encrypted on your device.</span></li>
            <li><b>3</b><span>Ask questions and explore people, topics and history.</span></li>
          </ol>
          <Button disabled={v.saving} onClick={() => setImporting(true)}>
            <Upload /> Import archive
          </Button>
        </section>
      ) : (
        <>
          <div className="niq-stats">
            {stats.map((s) => (
              <Link to={s.to} className="panel niq-stat" key={s.label}>
                <span className={`icon-tile ${s.tone}`}><s.icon size={18} /></span>
                <span className="stat-value">{s.value.toLocaleString()}</span>
                <span className="niq-muted">{s.label}</span>
              </Link>
            ))}
          </div>

          <div className="niq-columns">
            <section className="panel niq-card niq-wide">
              <header><h2>Archive activity</h2><span className="niq-muted">12 months to your newest record</span></header>
              {view.months.length ? (
                <div className="niq-bars" role="img" aria-label={view.months.map((m) => `${m.month}: ${m.count}`).join(", ")}>
                  {view.months.map((m) => (
                    <div key={m.month} title={`${m.month}: ${m.count} records`}>
                      <span style={{ height: `${(m.count / peak) * 100}%` }} />
                      <small>{new Date(`${m.month}-01T00:00:00Z`).toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}</small>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="niq-muted">No dated records yet.</p>
              )}
            </section>

            <section className="panel niq-card">
              <header><h2>Recurring topics</h2><Link to="/patterns">All <ArrowRight size={12} /></Link></header>
              {view.topics.map((t) => (
                <button type="button" className="niq-meter" key={t.topic} onClick={() => ask(t.topic)}>
                  <span>{t.topic}</span><b>{t.count}</b>
                  <i style={{ width: `${(t.count / (view.topics[0]?.count ?? 1)) * 100}%` }} />
                </button>
              ))}
              {!view.topics.length && <p className="niq-muted">No topic keywords found yet.</p>}
            </section>

            <section className="panel niq-card">
              <header><h2>Top companies</h2><Link to="/leads">Research <ArrowRight size={12} /></Link></header>
              {view.companies.map((c) => (
                <button type="button" className="niq-meter" key={c.label} onClick={() => ask(c.label)}>
                  <span>{c.label}</span><b>{c.count}</b>
                  <i style={{ width: `${(c.count / (view.companies[0]?.count ?? 1)) * 100}%` }} />
                </button>
              ))}
              {!view.companies.length && <p className="niq-muted">No company names recorded.</p>}
            </section>

            <section className="panel niq-card niq-wide">
              <header><h2>Quiet for 6+ months</h2><span className="niq-muted">By latest item from them in your archive</span></header>
              {view.quiet.map((p) => (
                <Link to="/person/$id" params={{ id: p.id }} className="niq-row" key={p.id}>
                  <span className="niq-avatar">{initialsOf(p.name)}</span>
                  <span className="niq-grow"><b>{p.name}</b><small>{[p.role, p.company].filter(Boolean).join(" · ")}</small></span>
                  <span className="niq-end"><b>{p.interactions} items</b><small>Last {formatDate(p.lastContact)}</small></span>
                </Link>
              ))}
              {!view.quiet.length && <p className="niq-muted">No matching people. Matches need a connection and an interaction with the same name.</p>}
            </section>
          </div>

          <section>
            <h2 className="niq-title">Latest evidence</h2>
            <EvidenceList records={view.recent} search={false} />
          </section>
        </>
      )}
      <VaultImport open={importing} onOpenChange={setImporting} />
    </div>
  );
}
