import { createFileRoute } from '@tanstack/react-router';
import { VaultPage } from '@/components/networkiq/vault/pages';
import { pageHead } from '@/lib/networkiq';
export const Route=createFileRoute('/_authenticated/past-resumes')({head:()=>pageHead('Past resumes','Explore original historical resume evidence in your encrypted NetworkIQ vault.'),component:Page});

function Page(){return <VaultPage pagePath="/past-resumes"/>;}
