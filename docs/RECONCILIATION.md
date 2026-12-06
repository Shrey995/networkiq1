# Open items found while reconciling the spec and marketing playbook

Verify each before publishing claims.

1. **Next.js master prompt is superseded.** It specified server-side ingestion, pgvector and server RAG, which contradicts the zero-knowledge design. Do not implement it on this repo.
2. **Model name.** The spec lists "GPT-6.1-sol" next to GPT-4o in the AI gateway row. Confirm the real model identifiers.
3. **Paddle.** The playbook says billing runs through Paddle; the spec's stack table does not list it. Confirm and add to the spec and to `/who-touches-your-data`.
4. **Email provider.** The playbook lists "email" as a third party. Confirm which provider sends auth emails.
5. **Metadata visible to the server.** Ciphertext is unreadable, but account email, record IDs, timestamps and approximate sizes are likely visible. Confirm and state this plainly on the transparency page.
6. **Lovable AI Gateway.** Approved snippets pass through it to the model provider. Confirm retention and training terms and link them from `/privacy`.
7. **Routes missing from the playbook.** `/leads` and `/hires` exist in the spec but the playbook does not position them.
8. **Competitor pricing.** Re-check Dex, folk, Mesh and Mogul vendor pages before quoting.
9. **Brand check.** Trademark search for "NetworkIQ" is still open.
10. **Claims language.** Avoid "military-grade", "unhackable", "100% secure". "Even we can't read your network" is only accurate for record contents; keep the metadata caveat nearby.
