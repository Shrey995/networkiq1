import { createFileRoute } from '@tanstack/react-router';
import { VaultPage } from '@/components/networkiq/vault/pages';
import { pageHead } from '@/lib/networkiq';
export const Route=createFileRoute('/_authenticated/leads')({head:()=>pageHead('Lead research','Research archived professional roles and companies with verifiable evidence.'),component:Page});

function Page(){return <VaultPage pagePath="/leads"/>;}
