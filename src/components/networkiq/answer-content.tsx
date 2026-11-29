import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Link } from '@tanstack/react-router';
import { safeExternalUrl } from '@/lib/networkiq';
import { formatAnswerCitations, type AnswerSource } from '@/lib/answer-citations';

export function AnswerContent({ text, sources }: { text: string; sources: readonly AnswerSource[] }) {
  return <div className="min-w-0 space-y-4 break-words text-sm leading-7 [overflow-wrap:anywhere]">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
      h1: ({ children }) => <h3 className="mt-6 text-lg font-semibold leading-7">{children}</h3>,
      h2: ({ children }) => <h3 className="mt-6 text-base font-semibold leading-7">{children}</h3>,
      h3: ({ children }) => <h3 className="mt-6 text-base font-semibold leading-7">{children}</h3>,
      h4: ({ children }) => <h4 className="mt-5 font-semibold">{children}</h4>,
      p: ({ children }) => <p className="my-3">{children}</p>,
      ul: ({ children }) => <ul className="my-3 list-disc space-y-2 pl-5">{children}</ul>,
      ol: ({ children }) => <ol className="my-3 list-decimal space-y-2 pl-5">{children}</ol>,
      strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
      blockquote: ({ children }) => <blockquote className="my-4 border-l-2 pl-4 text-muted-foreground">{children}</blockquote>,
      pre: ({ children }) => <pre className="my-4 max-w-full overflow-x-auto rounded-md bg-muted p-4 text-xs">{children}</pre>,
      code: ({ children }) => <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">{children}</code>,
      table: ({ children }) => <div className="my-4 max-w-full overflow-x-auto"><table className="w-full border-collapse text-left text-xs">{children}</table></div>,
      th: ({ children }) => <th className="border bg-muted p-2 font-semibold">{children}</th>,
      td: ({ children }) => <td className="border p-2">{children}</td>,
      img: () => null,
      a: ({ href, children }) => {
        const source = sources.find(item => href === `#archive-source-${item.id}`);
        if (source) return <Link to={source.type === 'connection' ? '/person/$id' : '/document/$id'} params={{ id: source.id }} title={source.title} aria-label={`Source ${sources.indexOf(source) + 1}: ${source.title}`} className="mx-0.5 inline text-xs font-semibold text-primary underline decoration-primary/30 underline-offset-2 focus-visible:outline focus-visible:outline-ring">[{children}]</Link>;
        const url = href ? safeExternalUrl(href) : undefined;
        return url ? <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{children}</a> : <span>{children}</span>;
      },
    }}>{formatAnswerCitations(text, sources)}</ReactMarkdown>
  </div>;
}