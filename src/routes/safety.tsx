import { createFileRoute,Link } from '@tanstack/react-router';
import { ResponsibleUse } from '@/components/networkiq/responsible-use';
import { pageHead } from '@/lib/networkiq';
export const Route=createFileRoute('/safety')({head:()=>pageHead('LinkedIn & safe use','Plain-English LinkedIn, privacy, AI and anti-abuse rules for NetworkIQ.'),component:()=> <main className="mx-auto max-w-3xl px-6 py-12"><h1 className="mb-7 text-3xl font-semibold">LinkedIn & safe use</h1><ResponsibleUse/><Link className="mt-8 inline-block text-primary" to="/">Back to NetworkIQ</Link></main>});