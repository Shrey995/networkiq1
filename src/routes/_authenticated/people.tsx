import { createFileRoute } from '@tanstack/react-router';
import { IntelligencePage } from '@/components/networkiq/destination-pages';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/people')({ head: () => pageHead('People Intelligence', 'People Intelligence grounded in your private NetworkIQ archive.'), component: Page });
function Page() { return <IntelligencePage module="People" />; }
