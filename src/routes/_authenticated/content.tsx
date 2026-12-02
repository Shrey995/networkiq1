import { VaultPage } from '@/components/networkiq/vault/pages';
import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/content')({ head: () => pageHead('Content Intelligence', 'Content Intelligence grounded in your private NetworkIQ archive.'), component: Page });

function Page(){return <VaultPage pagePath="/content"/>;}
