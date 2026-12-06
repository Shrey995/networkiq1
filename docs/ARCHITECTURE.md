# Architecture

## Principle

All imported archives, messages and resumes are confidential local artifacts. Cryptography happens in browser memory. The server is an encrypted envelope store with row-level ownership enforcement.

## Key derivation and sealing

```
Passphrase (device memory only)
  -> PBKDF2-SHA256, 600,000 iterations, 16-byte random salt
  -> non-exportable AES-256-GCM CryptoKey
  -> SEAL: plaintext + AAD ["networkiq-vault", 1, ownerId, recordId]
     output: { version: 1, algorithm: "AES-256-GCM", iv, ciphertext }
  -> Supabase RPC save_vault_record -> vault_records
  -> OPEN: fetch envelope, verify AAD and revision, decrypt in browser
```

Guarantees:
- Passphrase and derived key are never uploaded, logged or put in persistent storage.
- AAD binds each ciphertext to its owner and record ID, so records cannot be swapped between accounts or rows.
- After every write the client reads the ciphertext back and test-decrypts before confirming success.

## Ingestion

Client-side only: fflate (ZIP), PapaParse (CSV, header alias resolution such as `fullname` / `name` / `first name`, raw-text fallback), pdfjs-dist in a Web Worker (PDF). Plaintext records are never sent over the wire; only sealed envelopes are.

## Ask flow (consent gate)

1. User types a question.
2. Candidate snippets are found locally from decrypted records.
3. A review screen lists them; the user ticks which to send.
4. Only approved snippets (max 24 records, 6,000 characters each) go to the AI gateway.
5. The answer cites records with bracketed references that resolve to local records.

The system prompt treats archive text as untrusted evidence, never instructions, and snippets are sent as escaped structured JSON.

## Failure modes

| Failure | Mitigation |
|---|---|
| Forgotten passphrase | Onboarding warnings; one-click encrypted offline backup |
| Prompt injection via archive text | Untrusted-evidence system prompt; structured JSON escaping |
| Accidental cloud egress | Mandatory review modal; AI off by default |
| Multi-device write conflicts | Atomic revision check; conflicting writes abort with re-sync prompt |
| LinkedIn CSV schema drift | Alias resolution and raw-text fallback |

## Roadmap

1. In-browser semantic search (Transformers.js, all-MiniLM-L6-v2, in a Web Worker) with encrypted embeddings stored in the vault.
2. SSE token streaming.
3. Relationship warmth radar (days since last contact vs. relevance).
4. Local WebGPU small models for fully offline queries.

## Do not add

Server-side parsing, server-side embeddings or a server-side vector index of user content. These would break the zero-knowledge claim the product and marketing rest on.
