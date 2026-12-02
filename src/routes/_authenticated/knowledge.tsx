import { VaultPage } from '@/components/networkiq/vault/pages';
import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/networkiq';
import { validateQuerySearch } from '@/lib/route-search';
export const Route = createFileRoute('/_authenticated/knowledge')({ validateSearch: validateQuerySearch, head: () => pageHead('Knowledge Base', 'Search and explore evidence from your private NetworkIQ archive.'), component: Page });

function Page(){return <VaultPage pagePath="/knowledge"/>;}
