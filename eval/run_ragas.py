"""Score NetworkIQ retrieval and answers with Ragas. Synthetic fixtures only: never use real archives.

ID-based retrieval metrics need no API key. With OPENAI_API_KEY set, answers are also
generated and judged for faithfulness, context recall and answer relevancy.
"""

import asyncio
import json
import math
import os
import sys
from pathlib import Path

from ragas.dataset_schema import SingleTurnSample
from ragas.metrics import IDBasedContextPrecision, IDBasedContextRecall

THRESHOLDS = {
    "id_recall": 0.9,
    "id_precision": 0.7,
    "abstention": 1.0,
    "faithfulness": 0.85,
    "context_recall": 0.85,
    "answer_relevancy": 0.6,
}


async def main() -> int:
    data = json.loads((Path(__file__).parent / "samples.json").read_text(encoding="utf-8"))
    scores: dict[str, list[float]] = {}

    def add(name: str, value: float) -> None:
        if math.isnan(value):
            print(f"warning: {name} returned no score for one sample")
            value = 0.0
        scores.setdefault(name, []).append(value)

    judge = None
    if os.getenv("OPENAI_API_KEY"):
        from openai import AsyncOpenAI
        from ragas.embeddings import OpenAIEmbeddings
        from ragas.llms import llm_factory
        from ragas.metrics.collections import AnswerRelevancy, ContextRecall, Faithfulness

        client = AsyncOpenAI()
        model = os.getenv("EVAL_MODEL", "gpt-4o-mini")
        llm = llm_factory(model, client=client)
        embeddings = OpenAIEmbeddings(client=client, model="text-embedding-3-small")
        judge = (
            client,
            model,
            Faithfulness(llm=llm),
            ContextRecall(llm=llm),
            AnswerRelevancy(llm=llm, embeddings=embeddings),
        )
    else:
        print("OPENAI_API_KEY not set: running retrieval metrics only.")

    for s in data["samples"]:
        if not s["reference_context_ids"]:
            add("abstention", float(not s["retrieved_context_ids"]))
            continue
        if not s["retrieved_context_ids"]:
            add("id_recall", 0.0)
            add("id_precision", 0.0)
            continue
        ids = SingleTurnSample(
            retrieved_context_ids=s["retrieved_context_ids"],
            reference_context_ids=s["reference_context_ids"],
        )
        add("id_recall", await IDBasedContextRecall().single_turn_ascore(ids))
        add("id_precision", await IDBasedContextPrecision().single_turn_ascore(ids))
        if judge is None:
            continue
        client, model, faithfulness, recall, relevancy = judge
        reply = await client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": data["system_prompt"]},
                {
                    "role": "user",
                    "content": json.dumps({"question": s["user_input"], "evidence": s["retrieved_contexts"]}),
                },
            ],
        )
        answer = reply.choices[0].message.content or ""
        question, contexts = s["user_input"], s["retrieved_contexts"]
        result = await faithfulness.ascore(user_input=question, response=answer, retrieved_contexts=contexts)
        add("faithfulness", result.value)
        result = await recall.ascore(user_input=question, retrieved_contexts=contexts, reference=s["reference"])
        add("context_recall", result.value)
        result = await relevancy.ascore(user_input=question, response=answer)
        add("answer_relevancy", result.value)

    failed = False
    for name, values in scores.items():
        mean = sum(values) / len(values)
        ok = mean >= THRESHOLDS[name]
        failed |= not ok
        print(f"{name:18} {mean:.3f}  (min {THRESHOLDS[name]})  {'PASS' if ok else 'FAIL'}")
    return int(failed)


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
