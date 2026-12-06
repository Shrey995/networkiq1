import { VaultPage } from '@/components/networkiq/vault/pages';
import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/networkiq';
export const Route=createFileRoute('/')({head:()=>pageHead('Your network, searchable. Your data, private.','Upload your LinkedIn export. NetworkIQ encrypts it in your browser, then helps you search, remember and ask questions about your network, with a source for every answer.'),component: Page});

function Page(){return <VaultPage pagePath="/"/>;}
