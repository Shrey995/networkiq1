import { createFileRoute } from '@tanstack/react-router';
import { AuthPage } from '@/components/networkiq/auth-page';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/auth')({ head: () => pageHead('Sign in', 'Sign in or create your private NetworkIQ workspace.'), component: AuthPage });
