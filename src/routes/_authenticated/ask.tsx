import { createFileRoute } from '@tanstack/react-router';
import { AskPage } from '@/components/networkiq/destination-pages';
import { pageHead } from '@/lib/networkiq';
import { validateQuerySearch } from '@/lib/route-search';
export const Route = createFileRoute('/_authenticated/ask')({ validateSearch: validateQuerySearch, head: () => pageHead('Ask NetworkIQ', 'Search and explore evidence from your private NetworkIQ archive.'), component: Page });
function Page() { const { q } = Route.useSearch(); return <AskPage initialQuery={q ?? ''} />; }
