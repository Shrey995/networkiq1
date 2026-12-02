import { VaultPage } from '@/components/networkiq/vault/pages';
import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/document/$id')({ head: () => pageHead('Archive document', 'View original evidence from your own NetworkIQ archive.'), component: Page });

function Page(){return <VaultPage pagePath="/document/$id"/>;}
