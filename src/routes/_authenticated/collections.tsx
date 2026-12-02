import { VaultPage } from '@/components/networkiq/vault/pages';
import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/collections')({ head: () => pageHead('Collections', 'Your private NetworkIQ collections.'), component: Page });

function Page(){return <VaultPage pagePath="/collections"/>;}
