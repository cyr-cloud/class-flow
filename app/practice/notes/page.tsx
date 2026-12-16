import type { Metadata } from 'next';
import Link from 'next/link';
import { loadPractice } from '@/lib/practice/load';
import { listMistakes } from '@/lib/practice/mistakes';
import { buildMistakeNote, type NoteGroup } from '@/lib/practice/mistakeNote';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '오답 노트 · 배움 오솔길 — ClassFlow', robots: { index: false, follow: false } };

// 배움 오솔길 오답 노트(PRAC-17, 2026-12-14 사용자 「틀린 문제만 따로 모아놓는 오답노트 같은 것도 있으면 좋겠어」).
// 계정에 남은 틀린 문제·정답 본 문제를 대분류 > 과목으로 묶는다. 다시 풀어 맞히면 「다시 맞힌 문제」로 내려간다(발자국 추가 없음).
const day = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' });
};

function Groups({ groups, fixed }: { groups: NoteGroup[]; fixed?: boolean }) {
  return groups.map((g) => (
    <section key={g.id} className="mt-8 border-t-2 border-line-strong pt-4" aria-labelledby={`note-${fixed ? 'f' : 'o'}-${g.id}`}>
      <h2 id={`note-${fixed ? 'f' : 'o'}-${g.id}`} className="text-2xl font-bold text-ink">{g.name}</h2>
      {g.subjects.map((s) => (
        <div key={s.id} className="mt-4">
          <h3 className="text-lg font-bold text-ink">{s.name} <span className="text-sm font-normal text-mute">{s.entries.length}문제</span></h3>
          <ul className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-paper">
            {s.entries.map((e) => (
              <li key={e.problem}>
                <Link href={e.href} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-cream focus-visible:outline-2 focus-visible:outline-mocha">
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-mute">{e.unit}</span>
                    <b className="block truncate text-[15px] text-ink">{e.title}</b>
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5 text-xs">
                    {e.stages.map((st) => (
                      <span key={st.stage} className={`rounded-full px-2 py-0.5 ${st.fixed ? 'bg-tendril/15 text-ink-soft' : 'bg-mocha-tint text-mocha-deep'}`}>
                        {e.stages.length > 1 || st.stage > 1 ? `${st.stage}단계 · ` : ''}{st.fixed ? '다시 맞힘' : st.wrong > 0 ? `${st.wrong}번 틀림${st.revealed ? ' · 정답 봄' : ''}` : '정답 봄'}
                      </span>
                    ))}
                  </span>
                  <span className="w-24 shrink-0 text-right text-xs text-mute">{day(e.lastWrongAt)}</span>
                  <span className="shrink-0 text-sm font-semibold text-mocha-deep">{fixed ? '다시 보기' : '다시 풀기'} →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  ));
}

export default async function MistakeNotePage() {
  const rowsP = listMistakes(); // 자격 확인과 함께 보낸다(PRAC-26)
  const data = await loadPractice('/practice/notes');
  const rows = await rowsP;
  const note = buildMistakeNote(rows ?? [], data.items);
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <nav aria-label="현재 위치" className="flex items-center gap-2 text-sm">
        <Link href="/practice" className="text-mute hover:text-mocha">배움 오솔길</Link>
        <span aria-hidden className="text-line-strong">/</span>
        <span aria-current="page" className="font-bold text-ink">오답 노트</span>
      </nav>
      <h1 className="mt-2 text-3xl font-bold text-ink">오답 노트</h1>
      <p className="mt-1 text-sm text-ink-soft">채점에서 틀렸거나 정답을 본 문제를 모았어요. 다시 풀어 맞히면 아래 「다시 맞힌 문제」로 옮겨져요. 다시 맞혀도 발자국은 더 주지 않아요.</p>
      {rows === null && <p className="mt-6 rounded-xl bg-cream px-4 py-3 text-sm text-ink-soft">오답 노트를 준비 중이에요. 조금 뒤에 다시 열어 주세요.</p>}
      {rows !== null && note.openCount === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-line-strong bg-paper px-6 py-10 text-center">
          <p className="text-lg font-bold text-ink">{note.fixedCount ? '틀린 문제를 모두 다시 맞혔어요.' : '아직 틀린 문제가 없어요.'}</p>
          <p className="mt-1 text-sm text-mute">문제를 풀다 틀리거나 정답을 보면 여기에 모여요.</p>
          <Link href="/practice" className="mt-4 inline-block rounded-full bg-ink px-5 py-2 text-sm font-semibold text-paper">문제 풀러 가기</Link>
        </div>
      )}
      {note.openCount > 0 && <p className="mt-6 text-sm text-ink-soft">다시 풀 문제 <b className="text-ink">{note.openCount}개</b></p>}
      <Groups groups={note.open} />
      {note.fixedCount > 0 && (
        <details className="mt-10 rounded-2xl border border-line bg-cream px-5 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-ink-soft">다시 맞힌 문제 {note.fixedCount}개 보기</summary>
          <Groups groups={note.fixed} fixed />
        </details>
      )}
    </main>
  );
}
