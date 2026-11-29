export type AnswerSource = { id: string; title: string; type: string; file: string };

// Keep numbering aligned with the supporting-source list; never link unknown evidence.
export function formatAnswerCitations(text: string, sources: readonly AnswerSource[]) {
  return text.replace(/\[(?:source\s+)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\]/gi, (_match: string, id: string) => {
    const index = sources.findIndex(source => source.id.toLowerCase() === id.toLowerCase());
    const source = sources[index];
    return source ? `[${index + 1}](#archive-source-${source.id})` : '[Source unavailable]';
  });
}