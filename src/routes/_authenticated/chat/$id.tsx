import { createFileRoute } from '@tanstack/react-router';
import { ChatView } from '@/components/networkiq/features';
import { pageHead } from '@/lib/networkiq';
export const Route = createFileRoute('/_authenticated/chat/$id')({ head: () => pageHead('Saved chat', 'A saved NetworkIQ conversation grounded in your archive.'), component: Page });
function Page() { const { id } = Route.useParams(); return <ChatView key={id} conversationId={id} />; }
