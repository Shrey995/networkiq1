import { createFileRoute } from '@tanstack/react-router';
import { LegalPage } from '@/components/networkiq/legal-page';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/privacy')({ head: () => pageHead('Privacy Policy', 'NetworkIQ privacy policy and responsible archive processing.'), component: Page });
function Page() { return <LegalPage kind="privacy" />; }
