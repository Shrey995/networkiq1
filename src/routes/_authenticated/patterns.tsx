import { createFileRoute } from '@tanstack/react-router';
import { VaultPage } from '@/components/networkiq/vault/pages';
import { pageHead } from '@/lib/networkiq';
export const Route=createFileRoute('/_authenticated/patterns')({head:()=>pageHead('Pattern detection','Review recurring topics grounded in your encrypted professional archive.'),component:Page});

function Page(){return <VaultPage pagePath="/patterns"/>;}
