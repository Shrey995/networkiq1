export function validateQuerySearch(search: Record<string, unknown>): { q?: string } {
  return typeof search['q'] === 'string' && search['q'].trim()
    ? { q: search['q'].slice(0, 1000) }
    : {};
}