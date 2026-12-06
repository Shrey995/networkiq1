import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Building2, Check, FileUser, MessagesSquare, Search, ShieldCheck, Sparkles, Upload, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { topicPatterns } from "@/lib/vault-model";
import { formatDate, initialsOf, monthlyActivity, quietContacts, summarizePeople, topValues } from "@/lib/insights";
import { FOCUSES } from "@/lib/playbooks";
import { useVault } from "./context";
import { setFocus, useFocus } from "./use-focus";
import { EvidenceList } from "./records";
import { VaultImport } from "./import";

const DEFAULT_QUESTIONS = [
  "Which connections mention angel investing or venture capital?",
  "Which archived roles mention recruiting or hiring?",
  "Find interactions about product management",
];

export function Dashboard() {
  const v = useVault();
  const navigate = useNavigate();
  const [importing, setImporting] = useState(false);
  const focus = useFocus();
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

  const steps = [
    { label: "Create your encrypted vault", done: true },
    { label: "Import your LinkedIn export or a resume", done: records.length > 0, action: records.length ? null : (
      <span className="niq-actions">
        <Button size="sm" disabled={v.saving} onClick={() => setImporting(true)}><Upload /> Import</Button>
        <Button size="sm" variant="ghost" asChild><Link to="/linkedin-export-guide">How to export</Link></Button>
      </span>
    ) },
    { label: "Choose your focus", done: focus !== null },
    { label: "Ask your first question", done: (v.data?.chats.length ?? 0) > 0, action: null },
    { label: "Save a shortlist to a collection", done: (v.data?.collections ?? []).some((c) => c.items.length > 0), action: null },
  ];
  const finished = steps.filter((x) => x.done).length;
  const questions = focus?.questions ?? DEFAULT_QUESTIONS;

  return (
    <div className="niq-stack">
      <section className="niq-hero">
        <p className="niq-badge">
          <ShieldCheck size={14} /> Vault unlocked · analysed on this device
        </p>
        <h1>{focus?.headline ?? "What will you use NetworkIQ for?"}</h1>
        <p className="niq-sub">{focus?.promise ?? "Pick a focus and we will tailor the shortcuts and questions. You can change it at any time."}</p>
        {!focus && (
          <div className="niq-focus">
            {FOCUSES.map((f) => (
              <button type="button" key={f.id} className="niq-focus-card" onClick={() => setFocus(f.id)}>
                <b>{f.label}</b>
                <small>{f.blurb}</small>
              </button>
            ))}
          </div>
        )}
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
          {questions.map((s) => (
            <button type="button" className="niq-chip" key={s} onClick={() => ask(s)}>
              {s}
            </button>
          ))}
        </div>
        {focus && (
          <div className="niq-actions niq-hero-actions">
            <Button asChild variant="outline" size="sm"><Link to={focus.tool.to}>{focus.tool.label} <ArrowRight /></Link></Button>
            <button type="button" className="niq-inline" onClick={() => setFocus(null)}>Change focus ({focus.label})</button>
          </div>
        )}
      </section>

      {finished < steps.length && (
        <section className="panel niq-card" aria-label="Getting started">
          <header><h2>Get started</h2><span className="niq-muted">{finished} of {steps.length} done</span></header>
          <div className="niq-progress" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={finished}><i style={{ width: `${(finished / steps.length) * 100}%` }} /></div>
          <ol className="niq-steps">
            {steps.map((x) => (
              <li key={x.label} className={x.done ? "is-done" : ""}>
                <span className="niq-tick">{x.done ? <Check size={13} /> : null}</span>
                <span className="niq-grow">{x.label}</span>
                {!x.done && x.action}
              </li>
            ))}
          </ol>
        </section>
      )}

      {!records.length ? (
        <p className="niq-muted niq-pass">Keep your vault passphrase in a password manager. NetworkIQ cannot recover it for you.</p>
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
              <header><h2>Worth reconnecting</h2><span className="niq-muted">No item from them in 6+ months, by your archive</span></header>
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
