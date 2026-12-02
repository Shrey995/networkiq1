import { VaultPage } from '@/components/networkiq/vault/pages';
import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/people')({ head: () => pageHead('People Intelligence', 'People Intelligence grounded in your private NetworkIQ archive.'), component: Page });

function Page(){return <VaultPage pagePath="/people"/>;}
