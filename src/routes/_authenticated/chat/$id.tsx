import { VaultPage } from '@/components/networkiq/vault/pages';
import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/chat/$id')({ head: () => pageHead('Saved chat', 'A saved NetworkIQ conversation grounded in your archive.'), component: Page });

function Page(){return <VaultPage pagePath="/chat/$id"/>;}
