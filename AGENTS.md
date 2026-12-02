<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application routing
- Keep private destination pages under the authenticated pathless layout and public account/legal pages at top level; this preserves existing navigation URLs without exposing private archive screens.
- Keep reusable destination views outside route files and validate optional search input centrally; this preserves route splitting and typed query links.

## AI answer presentation
- Render answers through the shared safe Markdown view and resolve numbered citations only against returned sources; this keeps evidence links verifiable without exposing raw IDs or rendering untrusted HTML.

## Chats and features
- Saved chats live at /chat/$id (conversation id in the route) and /ask starts a new one; threads reload from the database by URL.
- Gamification XP/badges are pure functions in src/lib/gamification.ts derived only from real workspace counts; never award unearned progress.
- Theme mode and accent are browser preferences in localStorage applied to <html> (.dark, data-accent); they are cosmetic, not account data.

## Encryption foundation
- Use browser Web Crypto for versioned vault envelopes with non-exportable AES-GCM keys derived by PBKDF2-SHA256 and authenticated owner/record binding; passphrases and keys never leave device memory.
- Persist workspace content and original files only as encrypted vault records with revision-checked saving and readback verification; legacy data is migrated and retired only by its signed-in owner after verified copying.
- Render private destinations through leaf wrappers passing a fixed page path to the shared vault gate; outgoing routes must not transiently render incoming views and discard consent state. No legacy readable-data endpoint may remain reachable.
- Cloud AI is disabled by default, checks account consent on the server and requires explicit per-request evidence approval; it never reads stored archives or persists readable prompts or outputs.
- Compute insights locally from all decrypted evidence with transparent keyword counts and source links; never infer buying intent, protected traits or automated hiring suitability.
