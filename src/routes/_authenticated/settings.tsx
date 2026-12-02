import { VaultPage } from '@/components/networkiq/vault/pages';
import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/settings')({ head: () => pageHead('Settings', 'Your private NetworkIQ settings.'), component: Page });

function Page(){return <VaultPage pagePath="/settings"/>;}
