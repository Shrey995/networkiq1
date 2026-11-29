import { createFileRoute } from '@tanstack/react-router';
import { CollectionsPage } from '@/components/networkiq/destination-pages';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/collections')({ head: () => pageHead('Collections', 'Your private NetworkIQ collections.'), component: CollectionsPage });
