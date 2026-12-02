import { VaultPage } from '@/components/networkiq/vault/pages';
import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/achievements')({ head: () => pageHead('Achievements', 'Your NetworkIQ level, XP and badges.'), component: Page });

function Page(){return <VaultPage pagePath="/achievements"/>;}
