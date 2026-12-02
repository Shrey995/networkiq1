import { VaultPage } from '@/components/networkiq/vault/pages';
import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/networkiq';
export const Route=createFileRoute('/')({head:()=>pageHead('Network overview','Your private professional intelligence workspace. Discover people, ideas and opportunities from your LinkedIn archive.'),component: Page});

function Page(){return <VaultPage pagePath="/"/>;}
