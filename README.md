# NetworkIQ

A private, searchable memory of your professional network. Import your LinkedIn export and resumes, ask questions in plain English, and get answers with citations. Data is encrypted in your browser before it is saved.

Live: https://networkiq.space · https://networkiq1.lovable.app

> Not affiliated with LinkedIn. NetworkIQ works with your LinkedIn data export.

## How it works

- **Zero-knowledge vault.** A passphrase you choose derives an AES-256-GCM key in the browser (PBKDF2-SHA256, 600,000 iterations). The passphrase and key are never uploaded. The server stores only encrypted envelopes.
- **In-browser import.** ZIP, CSV and PDF files are parsed on your device (fflate, PapaParse, pdfjs-dist in a Web Worker) and sealed into the vault.
- **Consent-gated AI.** Cloud AI is off by default. For each question, matching snippets are found locally and you tick the ones you approve before anything is sent to the AI gateway.
- **Cited answers.** Every answer carries bracketed citations that link to the original archive record.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full design and [docs/MARKETING_PLAYBOOK.md](docs/MARKETING_PLAYBOOK.md) for go-to-market.

## Stack

TanStack Start (Vite/Nitro SSR) · React 19 · TypeScript 5.8 · TanStack Router · Tailwind CSS v4 · Radix UI / shadcn · Web Crypto API · Supabase (Auth, Postgres, RLS) · Drizzle ORM · Lovable AI Gateway · react-markdown + remark-gfm

## Routes

| Route | Purpose |
|---|---|
| `/auth`, `/reset-password` | Sign in (magic link / password), recovery |
| `/privacy`, `/terms` | Policies and AI disclosures |
| `/who-touches-your-data` | Plain-language list of every service that handles data |
| `/linkedin-export-guide` | How to request your LinkedIn data export |
| `/` (authenticated) | Vault gate / overview |
| `/ask`, `/chat/$id` | Natural-language questions and saved threads |
| `/interactions` | Chronological message timeline |
| `/patterns`, `/leads`, `/hires` | Topic clustering, prospect filtering, candidate search |
| `/past-resumes`, `/resume` | Resume history and evidence-grounded CV builder |
| `/collections` | Curated contact groups |
| `/settings`, `/plans` | Cloud AI toggle, backup, purge vault, subscription |

## Limits

25 MB compressed archive · 100 MB expanded · 50,000 records per vault · 100,000 characters per record · cloud AI payload max 24 records / 6,000 characters each.

## Important constraint

A lost passphrase cannot be recovered. We never have it. The app prompts users to download an encrypted backup (`networkiq-encrypted-backup.json`).

## Local development

```bash
npm install
cp .env.example .env   # fill in values; see below
npm run dev
```

Environment variables: confirm against your project settings before deploying. Expected set: Supabase URL and anon key for the client, a Supabase service key for server functions only, and the AI gateway key for server functions only. Never expose server keys in browser code.

## Database

Schema lives in Drizzle (`vault_records`, `vault_settings`). Writes go through the `save_vault_record` RPC, which enforces ownership and a revision check (`p_revision`) so a stale second device cannot overwrite newer edits.
