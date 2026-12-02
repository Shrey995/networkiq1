import { VaultPage } from '@/components/networkiq/vault/pages';
import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/person/$id')({ head: () => pageHead('Person profile', 'View original evidence from your own NetworkIQ archive.'), component: Page });

function Page(){return <VaultPage pagePath="/person/$id"/>;}
