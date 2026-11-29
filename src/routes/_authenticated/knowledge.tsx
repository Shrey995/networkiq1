import { createFileRoute } from '@tanstack/react-router';
import { KnowledgePage } from '@/components/networkiq/destination-pages';
import { pageHead } from '@/lib/networkiq';
import { validateQuerySearch } from '@/lib/route-search';
export const Route = createFileRoute('/_authenticated/knowledge')({ validateSearch: validateQuerySearch, head: () => pageHead('Knowledge Base', 'Search and explore evidence from your private NetworkIQ archive.'), component: Page });
function Page() { const { q } = Route.useSearch(); return <KnowledgePage initialQuery={q ?? ''} />; }
