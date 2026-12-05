# Retrieval evaluation (Ragas)

From the project root:

```sh
npx tsx eval/export-samples.ts
python -m venv .venv && . .venv/bin/activate
pip install -r eval/requirements.txt
python eval/run_ragas.py
```

Set `OPENAI_API_KEY` to add the LLM-judged metrics. This is an offline developer check on
synthetic data. It calls OpenAI directly with your own key, so its model differs from the
app's gateway model. Never put real archive data in `fixtures.json`.
