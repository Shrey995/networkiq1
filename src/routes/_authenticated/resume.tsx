import { VaultPage } from '@/components/networkiq/vault/pages';
import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/resume')({ head: () => pageHead('Resume Builder', 'Build a resume, LinkedIn About or pitch bio from your archive.'), component: Page });

function Page(){return <VaultPage pagePath="/resume"/>;}
