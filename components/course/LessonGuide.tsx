import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { splitGuide } from '@/lib/course/guideParts';
import CopyPre from './CopyPre';

const parts: Components = {
  a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
  // eslint-disable-next-line @next/next/no-img-element -- 강사가 넣은 주소라 크기를 미리 알 수 없다
  img: ({ src, alt }) => <img src={typeof src === 'string' ? src : undefined} alt={alt ?? ''} loading="lazy" className="h-auto max-w-[min(100%,40rem)] rounded-xl border border-line-strong" />,
  table: ({ children }) => <div className="overflow-x-auto [&_table]:!w-max [&_table]:min-w-full [&_td]:max-w-60"><table>{children}</table></div>,
  pre: ({ children }) => <CopyPre>{children}</CopyPre>,
};

// 차시 실습 안내 (CLS-115): 표 · 접는 칸 · 복사 버튼 · 그림
export default function LessonGuide({ source }: { source: string }) {
  return (
    <div className="mt-3 grid max-w-4xl grid-cols-[minmax(0,1fr)] gap-4 break-keep text-[15px] leading-relaxed text-ink">
      {splitGuide(source).map((p, i) => p.kind === 'text' ? (
        <div key={i} className="guide-markdown min-w-0 [overflow-wrap:anywhere]"><ReactMarkdown remarkPlugins={[remarkGfm]} components={parts}>{p.md}</ReactMarkdown></div>
      ) : (
        <details key={i} className="group overflow-hidden rounded-xl border border-line-strong bg-paper">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-semibold text-ink hover:bg-gardenia">
            <span aria-hidden className="text-mocha transition-transform group-open:rotate-90">▸</span>{p.title}
          </summary>
          <div className="guide-markdown min-w-0 [overflow-wrap:anywhere] border-t border-line px-4 py-4"><ReactMarkdown remarkPlugins={[remarkGfm]} components={parts}>{p.md}</ReactMarkdown></div>
        </details>
      ))}
    </div>
  );
}
