import { createFileRoute } from '@tanstack/react-router';
import { IntelligencePage } from '@/components/networkiq/destination-pages';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/learning')({ head: () => pageHead('Learning Intelligence', 'Learning Intelligence grounded in your private NetworkIQ archive.'), component: Page });
function Page() { return <IntelligencePage module="Learning" />; }
