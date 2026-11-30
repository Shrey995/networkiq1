import { createFileRoute } from '@tanstack/react-router';
import { ResumePage } from '@/components/networkiq/features';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/resume')({ head: () => pageHead('Resume Builder', 'Build a resume, LinkedIn About or pitch bio from your archive.'), component: ResumePage });
