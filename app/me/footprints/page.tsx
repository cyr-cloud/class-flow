import type { Metadata } from 'next';
import Link from 'next/link';
import LevelHowTo from "@/components/LevelHowTo";
import LevelBar from '@/components/LevelBar';
import { redirect } from 'next/navigation';
import { checkGame } from '@/lib/auth/game';
import { footprintLabel, levelOf } from '@/lib/footprints/level';
import { readFootprintLog, readFootprints } from '@/lib/footprints/store';
import { currentUser } from '@/lib/supabase/server';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '발자국 내역 — ClassFlow', robots: { index: false } };

const DAY = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'short' });
const TIME = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

// 발자국 내역 (GAME-59). 얻은 것과 쓴 것을 날짜별로 보여 준다
export default async function FootprintsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  if (!(await currentUser())) redirect('/login?next=/me/footprints');
  if (!(await checkGame()).open) redirect('/me');
  const page = Math.max(1, Math.min(1000, Number.parseInt((await searchParams).page ?? '1', 10) || 1));
  const [mine, log] = await Promise.all([readFootprints(), readFootprintLog(page)]);
  const days = new Map<string, NonNullable<typeof log>['rows']>();
  for (const r of log?.rows ?? []) {
    const day = DAY.format(new Date(r.at));
    days.set(day, [...(days.get(day) ?? []), r]);
  }
  return (
    <PageContainer className="py-16">
      <Link href="/me" className="text-sm text-mute hover:text-mocha hover:underline">← 마이페이지</Link>
      <h1 className="mt-3 text-2xl font-bold text-ink">발자국 내역</h1>
      {mine && (
        <section aria-label="지금 발자국" className="mt-5 grid grid-cols-3 divide-x divide-line rounded-2xl border border-line-strong bg-paper py-4 text-center">
          {[['지금 발자국', mine.balance], ['쌓인 경험치', mine.earned], ['레벨', `Lv.${levelOf(mine.earned).level}`]].map(([k, v]) => (
            <p key={k}><span className="block text-xs text-mute">{k}</span><b className="text-xl tabular-nums text-ink">{v}</b></p>
          ))}
          <LevelBar earned={mine.earned} className="col-span-3 mx-5 mt-3 text-sm text-ink" />
        </section>
      )}
      {mine && <LevelHowTo className="mt-4" />}
      {!log && <p role="alert" className="mt-6 text-sm text-ink-soft">내역을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>}
      {log && log.rows.length === 0 && <p className="mt-6 rounded-2xl bg-gardenia px-5 py-8 text-center text-sm text-ink-soft">{page > 1 ? '더 이상 내역이 없어요.' : '아직 모은 발자국이 없어요. 마을에 출석하고 강아지의 퀴즈를 맞혀 보세요!'}</p>}
      {[...days].map(([day, rows]) => (
        <section key={day} aria-label={day} className="mt-6">
          <h2 className="text-sm font-bold text-ink-soft">{day}</h2>
          <ul className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line-strong bg-paper">
            {rows.map((r) => {
              const { icon, name } = footprintLabel(r.kind, r.amount);
              return (
                <li key={r.id} className="flex items-center gap-3 px-5 py-3">
                  <span aria-hidden="true" className="text-xl">{icon}</span>
                  <span className="min-w-0 flex-1 text-[15px] text-ink">{name}<span className="ml-2 text-xs text-mute tabular-nums">{TIME.format(new Date(r.at))}</span></span>
                  <b className={`text-[17px] tabular-nums ${r.amount > 0 ? 'text-mocha-deep' : 'text-mute'}`}>{r.amount > 0 ? '+' : '−'}{Math.abs(r.amount)}</b>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {(page > 1 || log?.more) && (
        <nav aria-label="내역 쪽" className="mt-6 flex justify-between text-sm font-medium">
          {page > 1 ? <Link href={page === 2 ? '/me/footprints' : `/me/footprints?page=${page - 1}`} className="text-ink hover:text-mocha">← 최근 내역</Link> : <span />}
          {log?.more && <Link href={`/me/footprints?page=${page + 1}`} className="text-ink hover:text-mocha">이전 내역 →</Link>}
        </nav>
      )}
      <p className="mt-8 text-xs leading-relaxed text-mute">레벨은 출석과 강아지 퀴즈로 얻은 발자국으로만 올라요. 대결, 선물, 꼬마 AI로 얻은 발자국은 쓸 수 있지만 레벨에는 들어가지 않아요.</p>
    </PageContainer>
  );
}
