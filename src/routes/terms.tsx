import { createFileRoute } from '@tanstack/react-router';
import { LegalPage } from '@/components/networkiq/legal-page';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/terms')({ head: () => pageHead('Terms of Use', 'NetworkIQ terms of use and responsible archive processing.'), component: Page });
function Page() { return <LegalPage kind="terms" />; }
