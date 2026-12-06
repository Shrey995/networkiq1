import { createFileRoute } from '@tanstack/react-router';
import { VaultPage } from '@/components/networkiq/vault/pages';
import { pageHead } from '@/lib/networkiq';
export const Route=createFileRoute('/_authenticated/hires')({head:()=>pageHead('Talent search','Search the people and conversations in your own archive by role, skill and seniority.'),component:Page});

function Page(){return <VaultPage pagePath="/hires"/>;}
