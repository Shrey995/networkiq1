import { createFileRoute } from '@tanstack/react-router';
import { Overview } from '@/components/networkiq/overview';
import { pageHead } from '@/lib/networkiq';
export const Route=createFileRoute('/')({head:()=>pageHead('Network overview','Your private professional intelligence workspace. Discover people, ideas and opportunities from your LinkedIn archive.'),component:Overview});
