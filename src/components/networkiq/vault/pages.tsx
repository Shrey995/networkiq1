import { useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  LockKeyhole,
  Unlock,
  Upload,
  Trash2,
  Plus,
  ShieldCheck,
  ArrowUpRight,
  FileUser,
  MessagesSquare,
  ScanSearch,
  Users,
  ChartNoAxesCombined,
  Folder,
  Loader2,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { topicPatterns, interactionTimeline, localResume } from "@/lib/vault-model";
import { computeProgress } from "@/lib/gamification";
import { safeExternalUrl } from "@/lib/networkiq";
import { useAuth } from "../auth-context";
import { Brand } from "../brand";
import { AnswerContent } from "../answer-content";
import { Shell } from "../shell";
import { useVault } from "./context";
import { EvidenceList } from "./records";
import { VaultChat } from "./chat";
import { VaultImport } from "./import";
import { Plans } from "../plans";
import { LeadGeneration } from "./leads";

const insights = [
  { path: "/past-resumes", title: "Past resumes", icon: FileUser },
  { path: "/interactions", title: "Interactions", icon: MessagesSquare },
  { path: "/patterns", title: "Pattern detection", icon: ChartNoAxesCombined },
  { path: "/leads", title: "Lead research", icon: ScanSearch },
  { path: "/hires", title: "Potential hires", icon: Users },
  { path: "/collections", title: "Collections", icon: Folder },
] as const;

const headings: Record<string, string> = {
  "/past-resumes": "Past resumes",
  "/interactions": "Interactions",
  "/patterns": "Pattern detection",
  "/leads": "Lead research",
  "/hires": "Potential hires",
  "/people": "People intelligence",
  "/knowledge": "Knowledge base",
  "/content": "Content intelligence",
  "/learning": "Learning intelligence",
  "/career": "Career intelligence",
  "/relationships": "Relationship intelligence",
  "/research": "Research intelligence",
};

const RESUME_FILE = /resume|(^|[^a-z])cv([^a-z]|$)/i;

function errorText(e: unknown, fallback: string) {
  return e instanceof Error ? e.message : fallback;
}

function VaultGate() {
  const v = useVault();
  const { user, loading } = useAuth();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (submitting) return;
    if (!v.settings && password !== repeat) {
      toast.error("Passphrases must match.");
      return;
    }
    setSubmitting(true);
    try {
      await v.unlock(password, !v.settings);
      setPassword("");
      setRepeat("");
    } catch (e) {
      console.error("Unlock failed:", e);
      toast.error(errorText(e, "Could not unlock the vault."));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || v.loading) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-lg items-center justify-center gap-3 p-6">
        <Loader2 className="size-5 animate-spin" />
        Loading encrypted vault…
      </div>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16">
        <Brand />
        <h1 className="mb-3 mt-10 text-3xl font-semibold">NetworkIQ</h1>
        <p className="mb-8 text-sm text-muted-foreground">Your private professional archive.</p>
        <Button asChild>
          <Link to="/auth">Sign in to your vault</Link>
        </Button>
        <div className="mt-10 border-t pt-5">
          <Link className="text-xs text-primary" to="/privacy">
            Privacy & AI disclosures
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-6 py-12">
      <Brand />
      <LockKeyhole className="mt-10 size-10 text-primary" />
      <h1 className="mb-3 mt-5 text-2xl font-semibold">
        {v.settings ? "Unlock your vault" : "Create your encrypted vault"}
      </h1>
      <p className="mb-6 text-sm leading-7 text-muted-foreground">
        Your archive, chats and collections are encrypted on your device. Your passphrase is never uploaded. Losing it
        means losing access; resetting your account password does not unlock the vault.
      </p>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <label className="block text-xs font-medium">
          Vault passphrase
          <input
            className="input-control mt-2"
            type="password"
            autoComplete={v.settings ? "current-password" : "new-password"}
            aria-label="Vault passphrase"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={v.settings ? 1 : 12}
            required
          />
        </label>
        {!v.settings && (
          <label className="block text-xs font-medium">
            Confirm passphrase
            <input
              className="input-control mt-2"
              type="password"
              autoComplete="new-password"
              aria-label="Confirm vault passphrase"
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
              required
            />
          </label>
        )}
        {v.error && (
          <p role="alert" className="text-sm text-destructive">
            {v.error}
          </p>
        )}
        <Button type="submit" disabled={!password || submitting}>
          {submitting ? <Loader2 className="animate-spin" /> : <Unlock />}
          {v.settings ? "Unlock vault" : "Create vault"}
        </Button>
      </form>
      <p className="mt-6 text-xs leading-6 text-muted-foreground">
        Cloud AI is off by default. Account identity and encrypted file sizes remain visible to the service operator.
        Existing readable data stays readable until you complete migration. Historical backups may retain older copies.
      </p>
      <Button className="mt-5" variant="outline" onClick={() => void supabase.auth.signOut()}>
        Sign out
      </Button>
    </main>
  );
}

export function VaultPage({ pagePath }: { pagePath: string }) {
  const v = useVault();
  const pathname = useLocation().pathname;

  if (!v.data) return <VaultGate />;

  const path = pagePath;

  function content() {
    if (path === "/ask" || path.startsWith("/chat/")) return <VaultChat key={pathname} />;
    if (path === "/plans") return <Plans />;
    if (path === "/leads") return <LeadGeneration />;
    if (path === "/settings") return <VaultSettings />;
    if (path === "/collections") return <VaultCollections />;
    if (path === "/resume") return <VaultResume />;
    if (path === "/achievements") return <VaultAchievements />;
    if (path.startsWith("/person/") || path.startsWith("/document/")) return <VaultDetail />;
    if (path === "/") return <VaultOverview />;
    // The key resets the topic filter when moving between insight pages.
    return <InsightPage key={pathname} />;
  }

  return (
    <Shell>
      {v.legacy && (
        <section className="mb-6 border-l-4 border-destructive bg-muted p-4">
          <h2 className="text-sm font-semibold">Existing data needs encryption</h2>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">
            Older archives and chats are still readable in active storage until you migrate them. No automatic deletion.
          </p>
          <Button className="mt-3" variant="outline" asChild>
            <Link to="/settings">Review & migrate existing data</Link>
          </Button>
        </section>
      )}
      {content()}
    </Shell>
  );
}

function VaultOverview() {
  const v = useVault();
  const [importing, setImporting] = useState(false);
  const records = v.data?.records ?? [];
  const patterns = topicPatterns(records);
  const time = (date?: string | null) => (date ? Date.parse(date) || 0 : 0);
  const recent = [...records].sort((a, b) => time(b.date) - time(a.date)).slice(0, 5);
  const stats: [string, number][] = [
    ["Archive records", records.length],
    ["Connections", records.filter((r) => r.kind === "connections").length],
    ["Recurring topics", patterns.length],
    ["Saved chats", v.data?.chats.length ?? 0],
  ];

  return (
    <>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs text-success">
            <ShieldCheck className="size-4" />
            Encrypted vault unlocked
          </div>
          <h1 className="text-3xl font-semibold">NetworkIQ</h1>
          <p className="mt-2 text-sm text-muted-foreground">Your professional archive, in perspective.</p>
        </div>
        <Button disabled={v.saving} onClick={() => setImporting(true)}>
          <Upload />
          Import archive
        </Button>
      </div>
      <div className="mb-9 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, count]) => (
          <article className="panel p-5" key={label}>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-3 text-3xl font-semibold">{count.toLocaleString()}</p>
          </article>
        ))}
      </div>
      <h2 className="mb-4 text-sm font-semibold">Explore your evidence</h2>
      <div className="mb-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {insights.map((m) => (
          <article className="panel p-5" key={m.path}>
            <m.icon className="mb-4 size-6 text-primary" />
            <Button variant="link" className="h-auto p-0 text-sm" asChild>
              <Link to={m.path}>
                {m.title}
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
          </article>
        ))}
      </div>
      <section className="mb-8 border-y py-6">
        <h2 className="mb-3 text-sm font-semibold">Evidence coverage</h2>
        <div className="flex flex-wrap gap-6 text-xs text-muted-foreground">
          <span>{records.filter((r) => r.date).length} records with dates</span>
          <span>{records.filter((r) => r.kind === "resume").length} past resume records</span>
          <span>{interactionTimeline(records).length} interaction records</span>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Archive mentions are not proof of current buying intent, availability or investment willingness.
        </p>
      </section>
      <h2 className="mb-4 text-sm font-semibold">Recent archive evidence</h2>
      <EvidenceList records={recent} search={false} />
      <VaultImport open={importing} onOpenChange={setImporting} />
    </>
  );
}

function InsightPage() {
  const v = useVault();
  const path = useLocation().pathname;
  const [active, setActive] = useState("");
  const records = v.data?.records ?? [];
  const patterns = topicPatterns(records);

  let selected = records;
  if (["/leads", "/hires", "/people", "/career"].includes(path)) {
    selected = records.filter((r) => r.kind === "connections");
  }
  if (path === "/past-resumes") {
    selected = records.filter((r) => r.kind === "resume" || RESUME_FILE.test(r.file));
  }
  if (path === "/interactions" || path === "/relationships") {
    selected = interactionTimeline(records);
  }
  if (path === "/content") {
    selected = records.filter((r) => ["posts", "comments", "reactions"].includes(r.kind));
  }
  if (path === "/learning") {
    selected = records.filter((r) => ["saved", "posts", "comments", "activity"].includes(r.kind));
  }

  const filtering = path === "/patterns" && active !== "";

  return (
    <>
      <h1 className="mb-3 text-2xl font-semibold">{headings[path] ?? "Archive evidence"}</h1>
      {path === "/leads" && (
        <p className="mb-6 text-xs leading-6 text-muted-foreground">
          Research leads from archived companies and roles. These are keyword matches, not inferred intent or permission
          to contact.
        </p>
      )}
      {path === "/hires" && (
        <p className="mb-6 text-xs leading-6 text-muted-foreground">
          Explore recorded professional experience. No automated suitability scores, sensitive-trait inference or hiring
          decisions. Availability is unknown.
        </p>
      )}
      {path === "/past-resumes" && (
        <p className="mb-6 text-xs leading-6 text-muted-foreground">
          Historical resume evidence, alongside drafts you saved. Import PDF, text or Markdown resumes to compare
          versions.
        </p>
      )}
      {path === "/patterns" && (
        <>
          <p className="mb-6 text-xs text-muted-foreground">
            Topics counted across all imported records using explicit keyword rules, not personality inference.
          </p>
          <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {patterns.map((p) => (
              <article key={p.topic} className="panel p-4">
                <Button
                  className="h-auto whitespace-normal p-0 text-left"
                  variant="link"
                  aria-pressed={active === p.topic}
                  onClick={() => setActive(p.topic)}
                >
                  {p.topic}
                </Button>
                <p className="mt-2 text-xs text-muted-foreground">{p.count} evidence records</p>
              </article>
            ))}
          </div>
          {active && (
            <Button variant="outline" className="mb-4" onClick={() => setActive("")}>
              Clear topic
            </Button>
          )}
        </>
      )}
      {filtering ? (
        <EvidenceList key={active} records={records.filter((r) => r.topics.includes(active))} search={false} />
      ) : (
        <EvidenceList key="all" records={selected} />
      )}
    </>
  );
}

function VaultDetail() {
  const v = useVault();
  const id = useLocation().pathname.split("/").filter(Boolean).at(-1);
  const record = v.data?.records.find((r) => r.id === id);

  if (!record) return <p role="alert">This evidence record is not in your unlocked vault.</p>;

  const external = safeExternalUrl(record.url);

  return (
    <>
      <Button variant="link" asChild className="mb-6 p-0">
        <Link to="/knowledge">Back to archive</Link>
      </Button>
      <p className="mb-2 text-xs text-muted-foreground">
        {record.kind} · {record.file}
      </p>
      <h1 className="mb-4 break-words text-2xl font-semibold">{record.title}</h1>
      <p className="mb-6 text-xs text-muted-foreground">
        {record.date ? new Date(record.date).toLocaleDateString() : "No date recorded"}
      </p>
      <div className="whitespace-pre-wrap break-words border-y py-6 text-sm leading-7">{record.content}</div>
      {external && (
        <Button variant="link" asChild className="mt-4 p-0">
          <a href={external} target="_blank" rel="noreferrer">
            Original profile
          </a>
        </Button>
      )}
      <div className="mt-6">
        <EvidenceList records={[record]} search={false} />
      </div>
    </>
  );
}

function VaultCollections() {
  const v = useVault();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  async function create() {
    if (!v.data || !name.trim() || v.saving) return;
    try {
      await v.save({
        ...v.data,
        collections: [
          ...v.data.collections,
          {
            id: crypto.randomUUID(),
            name: name.trim(),
            description: description.trim(),
            items: [],
          },
        ],
      });
      setName("");
      setDescription("");
    } catch (e) {
      toast.error(errorText(e, "Could not create collection."));
    }
  }

  async function remove(id: string) {
    if (!v.data || !confirm("Delete this collection? Archive records will remain.")) return;
    try {
      await v.save({ ...v.data, collections: v.data.collections.filter((c) => c.id !== id) });
    } catch (e) {
      toast.error(errorText(e, "Delete failed."));
    }
  }

  async function clear(id: string) {
    if (!v.data || !confirm("Remove all saved references from this collection?")) return;
    try {
      await v.save({
        ...v.data,
        collections: v.data.collections.map((c) => (c.id === id ? { ...c, items: [] } : c)),
      });
    } catch (e) {
      toast.error(errorText(e, "Could not clear collection."));
    }
  }

  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Encrypted collections</h1>
      <form
        className="mb-8 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <input
          className="input-control"
          aria-label="Collection name"
          maxLength={150}
          placeholder="Collection name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="input-control"
          aria-label="Collection description"
          placeholder="Description"
          maxLength={500}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Button type="submit" disabled={!name.trim() || v.saving}>
          <Plus />
          Create
        </Button>
      </form>
      {!v.data?.collections.length && <p className="text-sm text-muted-foreground">No collections yet.</p>}
      {v.data?.collections.map((c) => (
        <section className="mb-8 border-b pb-6" key={c.id}>
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="break-words text-lg font-semibold">{c.name}</h2>
              <p className="mt-1 break-words text-xs text-muted-foreground">{c.description}</p>
            </div>
            <Button
              title="Delete collection"
              aria-label="Delete collection"
              variant="ghost"
              size="icon"
              disabled={v.saving}
              onClick={() => void remove(c.id)}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
          <EvidenceList records={v.data?.records.filter((r) => c.items.includes(r.id)) ?? []} search={false} />
          {c.items.length > 0 && (
            <Button className="mt-3" variant="outline" disabled={v.saving} onClick={() => void clear(c.id)}>
              Remove saved references
            </Button>
          )}
        </section>
      ))}
    </>
  );
}

function VaultResume() {
  const v = useVault();
  const [importing, setImporting] = useState(false);
  const records = v.data?.records ?? [];
  const evidence = records.filter((r) => ["profile", "employment", "resume"].includes(r.kind));
  const sources = evidence.map((r) => ({ id: r.id, title: r.title, type: r.kind, file: r.file }));

  async function build() {
    if (!v.data || !evidence.length || v.saving) return;
    try {
      const content = localResume(records);
      await v.save({
        ...v.data,
        resumes: [
          ...v.data.resumes,
          {
            id: crypto.randomUUID(),
            title: "Archive-based resume",
            content,
            date: new Date().toISOString(),
          },
        ],
      });
      toast.success("Draft saved");
    } catch (e) {
      toast.error(errorText(e, "Could not save draft."));
    }
  }

  return (
    <>
      <h1 className="mb-3 text-2xl font-semibold">Resume builder</h1>
      <p className="mb-6 text-xs leading-6 text-muted-foreground">
        {evidence.length} profile, employment and resume records. Local drafts preserve original facts; missing details
        are not invented.
      </p>
      <div className="mb-8 flex flex-wrap gap-3">
        <Button disabled={!evidence.length || v.saving} onClick={() => void build()}>
          <FileUser />
          Build local draft
        </Button>
        <Button variant="outline" disabled={v.saving} onClick={() => setImporting(true)}>
          <Upload />
          Import past resume
        </Button>
        <Button asChild variant="outline">
          <Link to="/ask">Optional AI refinement</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/past-resumes">Past resumes</Link>
        </Button>
      </div>
      {[...(v.data?.resumes ?? [])].reverse().map((draft) => (
        <section className="mb-8 border-t pt-5" key={draft.id}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">
              {draft.title} · {new Date(draft.date).toLocaleDateString()}
            </h2>
          </div>
          <AnswerContent text={draft.content} sources={sources} />
        </section>
      ))}
      <VaultImport open={importing} onOpenChange={setImporting} />
    </>
  );
}

function VaultAchievements() {
  const v = useVault();
  const records = v.data?.records ?? [];
  const progress = computeProgress({
    connections: records.filter((r) => r.kind === "connections").length,
    documents: records.length,
    topics: topicPatterns(records).length,
    chats: v.data?.chats.length ?? 0,
    collections: v.data?.collections.length ?? 0,
    goals: 0,
  });

  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Achievements</h1>
      <div className="mb-8 border-y py-6">
        <Trophy className="mb-3 size-8 text-primary" />
        <h2 className="text-xl font-semibold">
          Level {progress.level} · {progress.title}
        </h2>
        <p className="mt-3 text-xs text-muted-foreground">{progress.xp} XP from real vault activity</p>
        <Progress value={progress.pct} className="mt-4" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {progress.badges.map((b) => (
          <article key={b.name} className="panel p-5">
            <h3 className="text-sm font-semibold">
              {b.earned ? "✓ " : ""}
              {b.name}
            </h3>
            <p className="mt-3 text-xs text-muted-foreground">{b.description}</p>
            <Progress value={Math.min(100, (b.progress / b.goal) * 100)} className="mt-4" />
            <p className="mt-2 text-xs text-muted-foreground">
              {Math.min(b.progress, b.goal)}/{b.goal}
            </p>
          </article>
        ))}
      </div>
    </>
  );
}

function VaultSettings() {
  const v = useVault();
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (e) {
      toast.error(errorText(e, "Action failed."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="mb-8 text-2xl font-semibold">Privacy & vault settings</h1>
      <section className="mb-8 border-b pb-7">
        <h2 className="mb-3 text-lg font-semibold">Optional cloud AI</h2>
        <div className="flex items-center gap-3">
          <Switch
            aria-label="Allow optional cloud AI"
            checked={v.settings?.cloud_ai_enabled ?? false}
            disabled={busy}
            onCheckedChange={(enabled) => {
              if (
                enabled &&
                !confirm(
                  "Enable optional cloud AI? Approved readable records pass through the app server to OpenAI via Lovable AI and may be visible to the operator during processing. Every request still requires review and consent.",
                )
              ) {
                return;
              }
              void run(() => v.setCloud(enabled));
            }}
          />
          <span className="text-sm">
            {v.settings?.cloud_ai_enabled ? "Available — approve each request" : "Off — local analysis only"}
          </span>
        </div>
        <p className="mt-4 max-w-3xl text-xs leading-7 text-muted-foreground">
          No archive analysis runs automatically. Each cloud request shows exactly which records will be sent. Readable
          inputs are exposed during processing, so this mode does not provide developer-unreadable analysis. Stored
          results are encrypted in your browser. Opting out stops future requests, but cannot retract an already sent
          request.
        </p>
      </section>
      <section className="mb-8 border-b pb-7">
        <h2 className="mb-3 text-lg font-semibold">Existing data migration</h2>
        <p className="mb-4 text-xs leading-7 text-muted-foreground">
          {v.legacy
            ? "Your older readable records have not yet been retired. Migration copies all records and original files, verifies encrypted saving, then removes active readable copies. Historical backups, previous logs and provider processing cannot be retroactively erased by this migration."
            : "No active legacy workspace records were found. New archives, chats, resumes and collections use encrypted storage."}
        </p>
        {v.legacy && (
          <Button
            disabled={busy || v.saving}
            onClick={() => {
              if (
                confirm(
                  "Encrypt all your existing records and files, verify the copies, then delete their active readable originals? Keep your vault passphrase safe.",
                )
              ) {
                void run(() => v.migrate());
              }
            }}
          >
            {v.saving ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
            Encrypt & migrate my existing data
          </Button>
        )}
        {v.progress && (
          <p role="status" className="mt-3 text-xs">
            {v.progress}
          </p>
        )}
        {v.error && (
          <p role="alert" className="mt-3 text-xs text-destructive">
            {v.error}
          </p>
        )}
      </section>
      <section className="mb-8 border-b pb-7">
        <h2 className="mb-3 text-lg font-semibold">Erase workspace</h2>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="destructive"
            disabled={busy || v.saving || Boolean(v.legacy)}
            onClick={() => {
              if (!v.data || !confirm("Permanently erase the encrypted workspace and original encrypted files?")) {
                return;
              }
              void run(async () => {
                await v.erase();
                toast.success("Encrypted workspace erased");
              });
            }}
          >
            <Trash2 />
            Erase my encrypted workspace
          </Button>
        </div>
      </section>
      <p className="mb-8 text-xs leading-6 text-muted-foreground">
        Archive, connection, insight and resume exports are unavailable. Your browser or operating system can still
        capture information you can view.{" "}
        <Link className="text-primary" to="/safety">
          LinkedIn & safe-use rules
        </Link>{" "}
        ·{" "}
        <Link className="text-primary" to="/plans">
          Plans and trial
        </Link>
      </p>
      <p className="max-w-3xl text-xs leading-7 text-muted-foreground">
        The operator can see account identity, timing and encrypted sizes, but does not receive your passphrase or saved
        readable vault contents. A compromised device or modified app can still expose unlocked data. This
        implementation is not a blanket guarantee of legal compliance: controller identity, launch jurisdictions,
        retention, deletion schedules and AI agreements need qualified review.
      </p>
      <Button className="mt-6" variant="outline" disabled={busy || v.saving} onClick={v.lock}>
        <LockKeyhole />
        Lock vault
      </Button>
    </>
  );
}
