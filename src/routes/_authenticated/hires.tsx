import { createFileRoute } from '@tanstack/react-router';
import { VaultPage } from '@/components/networkiq/vault/pages';
import { pageHead } from '@/lib/networkiq';
export const Route=createFileRoute('/_authenticated/hires')({head:()=>pageHead('Potential hires','Explore archived professional experience without automated hiring decisions.'),component:Page});

function Page(){return <VaultPage pagePath="/hires"/>;}
