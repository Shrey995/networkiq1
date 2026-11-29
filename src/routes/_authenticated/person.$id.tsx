import { createFileRoute } from '@tanstack/react-router';
import { DetailPage } from '@/components/networkiq/destination-pages';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/person/$id')({ head: () => pageHead('Person profile', 'View original evidence from your own NetworkIQ archive.'), component: Page });
function Page() { const { id } = Route.useParams(); return <DetailPage id={id} kind="person" />; }
