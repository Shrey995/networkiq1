import { createFileRoute } from '@tanstack/react-router';
import { AchievementsPage } from '@/components/networkiq/features';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/achievements')({ head: () => pageHead('Achievements', 'Your NetworkIQ level, XP and badges.'), component: AchievementsPage });
