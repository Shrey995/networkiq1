import { createFileRoute } from '@tanstack/react-router';
import { VaultPage } from '@/components/networkiq/vault/pages';
import { pageHead } from '@/lib/networkiq';
export const Route=createFileRoute('/_authenticated/interactions')({head:()=>pageHead('Interactions','Explore your archived professional conversations locally.'),component:Page});

function Page(){return <VaultPage pagePath="/interactions"/>;}
