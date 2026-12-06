import { Link } from "@tanstack/react-router";
import { ArrowRight, Briefcase, Check, Download, Eye, FileUser, Lock, Megaphone, Search, ShieldCheck, Target, Upload, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRO_PLAN } from "@/lib/usage-policy";
import { Brand } from "./brand";

const pillars = [
  { icon: Lock, title: "Private by design", text: "Your archive is encrypted in your browser before it is saved. Your passphrase never leaves your device, so we cannot read your network." },
  { icon: Eye, title: "You stay in control of AI", text: "AI is off by default. If you turn it on, it only sees the snippets you tick on a review screen, for that one question." },
  { icon: ShieldCheck, title: "Answers you can check", text: "Every answer cites the record it came from. Open the source and judge it yourself." },
];

const steps = [
  { icon: Download, title: "Export your LinkedIn data", text: "Request your data archive from LinkedIn once. It arrives as a ZIP file.", link: { to: "/linkedin-export-guide", label: "Step-by-step guide" } },
  { icon: Upload, title: "Import it into your vault", text: "Drop in the ZIP or a past resume. It is read and encrypted on your device, never uploaded as plain text." },
  { icon: Search, title: "Ask and act", text: "Search people, companies and old conversations in plain English, then save shortlists to encrypted collections." },
];

const audiences = [
  { icon: Target, title: "Founders and investors", lead: "Who do I know who can help with this?", points: ["Find investors, advisors and operators you already know", "Recall who you spoke to about fundraising or a hire", "Spot contacts you have not spoken to in months"] },
  { icon: Briefcase, title: "Recruiters and talent partners", lead: "Who have I already talked to for this role?", points: ["Search your own connections by role, skill and seniority", "Re-surface past conversations with candidates", "Save shortlists to encrypted collections"], note: "Built for one person's vault. Shared team workspaces are not available yet." },
  { icon: Megaphone, title: "Marketers and partnerships", lead: "Which of my contacts fit this campaign?", points: ["Find partners, speakers, hosts and customers you know", "See who you know at an agency or target company", "Keep research notes in encrypted collections"] },
  { icon: Users, title: "Lead researchers", lead: "Who do I already know at this account?", points: ["Look up a company and see everyone you know there", "Filter by seniority and last contact", "No scraping and no enrichment: only data you own"] },
  { icon: FileUser, title: "Job seekers", lead: "What is my warmest way into a company?", points: ["See who you know at the companies you want to join", "Find recruiters and former colleagues in your archive", "Turn old resumes into a new draft, with facts left as they were"] },
];

const faqs = [
  { q: "Why not just use LinkedIn search?", a: "LinkedIn search finds profiles. NetworkIQ searches your own messages, history and resumes, and answers questions with the source shown." },
  { q: "Is AI reading my messages?", a: "Only if you turn it on, and only the snippets you tick for each question. Without that, search runs on your device." },
  { q: "Getting my LinkedIn export sounds like a hassle.", a: "It is a one-time request. We have a short guide, and you only need the Connections and Messages files to start." },
  { q: "What if I forget my passphrase?", a: "We cannot recover it, because we never have it. That is what keeps your network private. Save it in a password manager." },
  { q: "Who else touches my data?", a: "A few services do, such as sign-in, storage of encrypted records and payments. The page below lists each one and what it can and cannot see." },
  { q: "Is this affiliated with LinkedIn?", a: "No. NetworkIQ works with the data export that LinkedIn gives you. It is not affiliated with, endorsed by or sponsored by LinkedIn." },
];

function Answer() {
  return (
    <figure className="lp-demo" aria-label="Illustration of a cited answer, using made-up people">
      <figcaption className="lp-demo-tag">Illustration · made-up people</figcaption>
      <p className="lp-demo-q"><Search size={15} /> Who do I know with experience in AI infrastructure?</p>
      <p className="lp-demo-a">
        You have two connections with relevant experience. <b>Priya Sharma</b> <sup>[1]</sup> is a Staff AI Engineer building retrieval systems, and <b>David Marcus</b> <sup>[2]</sup> wrote to you about a vector search migration.
      </p>
      <ul className="lp-demo-src">
        <li><span>1</span> Connections.csv · Priya Sharma · NeuralCore</li>
        <li><span>2</span> Messages.csv · David Marcus · 2 Sep 2024</li>
      </ul>
    </figure>
  );
}

export function Landing() {
  const price = (PRO_PLAN.monthlyCents / 100).toFixed(0);
  return (
    <div className="lp">
      <header className="lp-nav">
        <Link to="/" aria-label="NetworkIQ home"><Brand /></Link>
        <nav aria-label="Sections">
          <a href="#how">How it works</a>
          <a href="#who">Who it is for</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="lp-nav-actions">
          <Button asChild variant="ghost" size="sm"><Link to="/auth">Sign in</Link></Button>
          <Button asChild size="sm"><Link to="/auth">Start free</Link></Button>
        </div>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-hero-copy">
            <p className="lp-eyebrow"><Lock size={13} /> Private network memory for your LinkedIn data</p>
            <h1>Your network, searchable. Your data, private.</h1>
            <p className="lp-sub">Upload your LinkedIn export. NetworkIQ encrypts it in your browser, then helps you search, remember and ask questions about your network, with a source for every answer.</p>
            <div className="lp-cta">
              <Button asChild size="lg"><Link to="/auth">Start free <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="outline"><a href="#how">See how it works</a></Button>
            </div>
            <p className="lp-fine">{PRO_PLAN.trialDays}-day free trial, no card needed. Not affiliated with LinkedIn.</p>
          </div>
          <Answer />
        </section>

        <section className="lp-band" aria-label="What makes it different">
          <div className="lp-pillars">
            {pillars.map((p) => (
              <article key={p.title}>
                <span className="icon-tile tone-blue"><p.icon size={18} /></span>
                <h2>{p.title}</h2>
                <p>{p.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="lp-section">
          <h2 className="lp-h2">From a CSV in a folder to an answer in minutes</h2>
          <ol className="lp-steps">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span className="lp-step-n">{i + 1}</span>
                <s.icon size={20} className="lp-step-icon" />
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                {s.link && <Link to={s.link.to} className="lp-link">{s.link.label} <ArrowRight size={13} /></Link>}
              </li>
            ))}
          </ol>
        </section>

        <section id="who" className="lp-section">
          <h2 className="lp-h2">Built for people who work with relationships</h2>
          <p className="lp-lede">Choose your focus after you sign up. NetworkIQ then shows the shortcuts and questions that suit your work.</p>
          <div className="lp-cards">
            {audiences.map((a) => (
              <article className="lp-card" key={a.title}>
                <span className="icon-tile tone-purple"><a.icon size={18} /></span>
                <h3>{a.title}</h3>
                <p className="lp-quote">“{a.lead}”</p>
                <ul>{a.points.map((x) => <li key={x}><Check size={14} />{x}</li>)}</ul>
                {a.note && <p className="lp-card-note">{a.note}</p>}
              </article>
            ))}
          </div>
        </section>

        <section className="lp-section lp-compare">
          <h2 className="lp-h2">Not another CRM</h2>
          <div className="lp-table" role="table" aria-label="NetworkIQ compared with a typical cloud CRM">
            <div role="row" className="lp-tr lp-th"><span role="columnheader" /><span role="columnheader">Typical cloud CRM</span><span role="columnheader">NetworkIQ</span></div>
            {[
              ["Who can read your contacts", "The vendor can", "Only you, with your passphrase"],
              ["How your data gets in", "Sync, scraping or enrichment", "Your own LinkedIn export"],
              ["How AI sees your data", "Often automatic", "Off by default, and you pick the snippets"],
              ["Where answers come from", "Summaries without sources", "Citations to the original records"],
            ].map(([a, b, c]) => (
              <div role="row" className="lp-tr" key={a}><span role="rowheader">{a}</span><span role="cell">{b}</span><span role="cell"><b>{c}</b></span></div>
            ))}
          </div>
          <p className="lp-fine">The trade-off: we cannot reset a lost passphrase, and you refresh your data by importing a new export.</p>
        </section>

        <section id="faq" className="lp-section lp-faq">
          <h2 className="lp-h2">Questions people ask</h2>
          {faqs.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}{f.q.startsWith("Who else") && <> <Link to="/who-touches-your-data" className="lp-link">See who touches your data</Link></>}</p>
            </details>
          ))}
        </section>

        <section className="lp-final">
          <h2>Find the right person in seconds.</h2>
          <p>{PRO_PLAN.trialDays}-day free trial, then ${price} a month. Cancel any time.</p>
          <Button asChild size="lg"><Link to="/auth">Unlock your network <ArrowRight /></Link></Button>
        </section>
      </main>

      <footer className="lp-footer">
        <div>
          <Brand />
          <p>Not affiliated with, endorsed by or sponsored by LinkedIn. LinkedIn is a trademark of LinkedIn Corporation.</p>
        </div>
        <nav aria-label="Legal and help">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/refunds">Refunds</Link>
          <Link to="/who-touches-your-data">Who touches your data</Link>
          <Link to="/linkedin-export-guide">Export guide</Link>
          <Link to="/safety">Safe use</Link>
        </nav>
      </footer>
    </div>
  );
}
