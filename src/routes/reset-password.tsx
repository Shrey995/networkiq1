import { createFileRoute } from '@tanstack/react-router';
import { ResetPasswordPage } from '@/components/networkiq/auth-page';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/reset-password')({ head: () => pageHead('Reset password', 'Securely reset your NetworkIQ account password.'), component: ResetPasswordPage });
