// 학생 과정 홈 칸 (CLS-03·05·08). 노션 「학생 공유자료」 콜아웃처럼: 공지는 펼쳐서, 나머지는 접어서 보인다.
import ReactMarkdown from 'react-markdown';
import { BLOCK_KINDS, type CourseBlock } from '@/lib/course/days';

const ICON = (b: CourseBlock) => BLOCK_KINDS[b.kind].split(' ')[0];

function Body({ block }: { block: CourseBlock }) {
  return (
    <>
      {block.body_md.trim() && (
        <div className="guide-markdown text-[15px] leading-relaxed text-ink">
          <ReactMarkdown components={{ a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> }}>
            {block.body_md}
          </ReactMarkdown>
        </div>
      )}
      {block.links.length > 0 && (
        <ul className={`grid gap-1.5 sm:grid-cols-2 ${block.body_md.trim() ? 'mt-3' : ''}`}>
          {block.links.map((l, i) => (
            <li key={`${l.url}-${i}`} className="min-w-0">
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="block truncate rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink hover:border-mocha hover:text-mocha">
                {l.label} <span aria-hidden className="text-mute">↗</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {!block.body_md.trim() && block.links.length === 0 && <p className="text-sm text-mute">아직 내용이 없어요.</p>}
    </>
  );
}

/** 공지(notice): 맨 위에 펼친 카드 */
export function NoticeBlocks({ blocks }: { blocks: CourseBlock[] }) {
  if (blocks.length === 0) return null;
  return (
    <div className="mt-8 grid gap-4">
      {blocks.map((b) => (
        <section key={b.id} aria-label={b.title} className="rounded-2xl border border-line-strong bg-mocha-tint px-5 py-4">
          <h2 className="mb-2 text-sm font-bold text-ink"><span aria-hidden>{ICON(b)}</span> {b.title}{!b.visible && <span className="ml-2 text-xs font-normal text-mute">숨김 — 강사만 보여요</span>}</h2>
          <Body block={b} />
        </section>
      ))}
    </div>
  );
}

/** 링크 묶음 · 커리큘럼 · 추가 학습자료 등: 누르면 펼쳐지는 칸.
 *  CLS-104 · 2026-12-24 사용자 「참고링크랑 수업일정이 너무 아래에 있어서 가독성 똥망」 — 공지 바로 아래로 올리고, 참고 링크 칸은 펼친 채로 보인다 */
/** CLS-104c: 접힌 칸이 펼쳐진다는 것을 글자로 보여 준다 — 작은 › 만으로는 눌러지는 칸인지 티가 안 났다 */
/** CLS-104f: 접는 칸 맨 앞 화살표(노션 토글처럼). 닫히면 ▸, 열리면 ▾ */
export function FoldArrow() {
  return (
    <span aria-hidden className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-mocha-tint text-xs text-mocha transition-transform group-open:rotate-90">▶</span>
  );
}

/** 오른쪽 끝 글자 표시 — 화살표는 FoldArrow 가 맨 앞에서 맡는다 */
export function FoldHint({ className = '' }: { className?: string }) {
  return (
    <span className={`shrink-0 text-xs font-semibold text-mocha ${className}`}>
      <span className="group-open:hidden">펼쳐 보기</span>
      <span className="hidden group-open:inline">접기</span>
    </span>
  );
}

export function FoldedBlocks({ blocks, className = 'mt-10' }: { blocks: CourseBlock[]; className?: string }) {
  if (blocks.length === 0) return null;
  return (
    <div className={`grid gap-3 ${className}`}>
      {blocks.map((b) => (
        <details key={b.id} open={b.kind === 'links'} className="group overflow-hidden rounded-2xl border border-line bg-paper">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3.5 hover:bg-cream">
            <FoldArrow />
            <span aria-hidden>{ICON(b)}</span>
            <span className="min-w-0 flex-1 font-semibold text-ink">{b.title}</span>
            {!b.visible && <span className="text-xs text-mute">숨김</span>}
            {b.links.length > 0 && <span className="text-xs text-mute">링크 {b.links.length}</span>}
            <FoldHint />
          </summary>
          <div className="border-t border-line px-5 py-4">
            <Body block={b} />
          </div>
        </details>
      ))}
    </div>
  );
}
