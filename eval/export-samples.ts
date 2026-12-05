/** Runs the app's real retriever over synthetic data and writes eval/samples.json for Ragas. */
import { readFileSync, writeFileSync } from "node:fs";
import { retrieveEvidence } from "../src/lib/rag";
import { SYSTEM_PROMPT } from "../src/lib/rag-prompt";

const read = (name: string) => new URL(name, import.meta.url);
const fixtures = JSON.parse(readFileSync(read("./fixtures.json"), "utf8"));

const samples = fixtures.questions.map((q: { question: string; reference: string; reference_ids: string[] }) => {
  const hits = retrieveEvidence(fixtures.records, q.question, { limit: 8 });
  return {
    user_input: q.question,
    reference: q.reference,
    reference_context_ids: q.reference_ids,
    retrieved_context_ids: hits.map((h) => h.id),
    retrieved_contexts: hits.map((h) => `[source ${h.id}] ${h.title}\n${h.content}`),
  };
});

writeFileSync(read("./samples.json"), JSON.stringify({ system_prompt: SYSTEM_PROMPT, samples }, null, 2));
console.log(`Wrote ${samples.length} samples`);
