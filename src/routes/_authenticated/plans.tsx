import { createFileRoute } from '@tanstack/react-router';
import { VaultPage } from '@/components/networkiq/vault/pages';
import { pageHead } from '@/lib/networkiq';
export const Route=createFileRoute('/_authenticated/plans')({head:()=>pageHead('Plans','NetworkIQ Pro with a seven-day no-card trial and clear subscription controls.'),component:()=> <VaultPage pagePath="/plans"/>});