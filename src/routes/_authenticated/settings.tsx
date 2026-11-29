import { createFileRoute } from '@tanstack/react-router';
import { SettingsPage } from '@/components/networkiq/destination-pages';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/settings')({ head: () => pageHead('Settings', 'Your private NetworkIQ settings.'), component: SettingsPage });
