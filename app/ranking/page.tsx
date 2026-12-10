import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { checkGame } from '@/lib/auth/game';
import { RANKING_TOP, type RankingRow } from '@/lib/ranking/model';
import { readLevelRanking } from '@/lib/ranking/store';
import { readLooks } from '@/lib/space/store';
import { currentUser } from '@/lib/supabase/server';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '레벨 랭킹 — ClassFlow', robots: { index: false } };

const MEDAL = ['🥇', '🥈', '🥉'];

// 레벨 랭킹 (GAME-144, 2026-12-10 사용자 「사이트에 … 전체 레벨 랭킹 보여주면 좋을거같우」).
// 로그인한 회원만 · 상위 50명 + 내 순위 · 대표 캐릭터 얼굴·닉네임·레벨·경험치 · 동점은 같은 등수 · 마이페이지에서 숨기기
export default async function RankingPage() {
  if (!(await currentUser())) redirect('/login?next=/ranking');
  const game = await checkGame();
  if (!game.open) redirect('/me');
  const data = await readLevelRanking();
  const looks = data ? await readLooks(data.top.flatMap((r) => (r.look ? [r.look] : [])), game.access === 'admin').catch(() => ({})) : {};
  const face = (r: RankingRow) => (r.look ? (looks as Record<string, { stand: string }>)[r.look]?.stand : undefined);
  const inTop = data?.top.some((r) => r.me) ?? false;

  return (
    <PageContainer className="py-16">
      <Link href="/me" className="text-sm text-mute hover:text-mocha hover:underline">← 마이페이지</Link>
      <p className="eyebrow mt-4">LEVEL RANKING</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">🏆 레벨 랭킹</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">지금까지 쌓은 경험치(마을 출석 · 강아지 퀴즈 · 길드 의뢰) 순위예요. 경험치가 같으면 같은 등수예요. 상위 {RANKING_TOP}명까지 보여요(경계에서 동점이면 함께 보여요).</p>

      {!data && <p role="alert" className="mt-6 rounded-2xl bg-gardenia px-5 py-6 text-sm text-ink-soft">랭킹을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>}

      {data && (
        <section aria-label="내 순위" className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-mocha bg-mocha-tint px-5 py-4">
          <span className="text-sm font-bold text-ink-soft">내 순위</span>
          <b className="text-2xl tabular-nums text-ink">{data.me.rank ? `${data.me.rank}위` : '아직 없음'}</b>
          <span className="text-sm text-ink-soft">Lv.{data.me.level} · 경험치 {data.me.xp}</span>
          <span className="basis-full text-xs text-mute">
            {game.access === 'admin' ? '운영자 계정은 목록에서 빠져요. 등수는 참고용이에요.' : data.me.hidden ? '랭킹에서 이름을 숨겨 두었어요. 이 등수는 나에게만 보여요.' : !data.me.rank ? '마을에 출석하고 강아지 퀴즈를 맞히면 랭킹에 올라요.' : inTop ? '아래 목록에서 내 줄이 표시돼요.' : `상위 ${RANKING_TOP}명 밖이에요. 조금만 더 모아 봐요!`}
          </span>
        </section>
      )}

      {data && data.top.length === 0 && <p className="mt-4 rounded-2xl bg-cream px-5 py-8 text-center text-sm text-ink-soft">아직 랭킹에 오른 사람이 없어요. 첫 주인공이 되어 보세요!</p>}
      {data && data.top.length > 0 && (
        <ol aria-label="레벨 랭킹 목록" className="mt-4 grid gap-2">
          {data.top.map((r, i) => {
            const img = face(r);
            return (
              <li key={i} aria-current={r.me ? 'true' : undefined} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${r.me ? 'border-2 border-mocha bg-paper' : r.rank === 1 ? 'bg-[#fff4d6]' : 'bg-cream'}`}>
                <span className="w-9 shrink-0 text-center text-lg font-bold tabular-nums text-ink">{MEDAL[r.rank - 1] ?? r.rank}</span>
                <span aria-hidden="true" className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-gardenia text-sm font-bold text-ink-soft">
                  {img
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={img} alt="" className="absolute left-1/2 top-0 w-[150%] max-w-none -translate-x-1/2" />
                    : (r.name.trim()[0] ?? '?')}
                </span>
                <b className="min-w-0 flex-1 break-all text-base text-ink">{r.name}{r.me && <span className="ml-2 rounded-full bg-mocha px-2 py-0.5 text-xs text-white">나</span>}</b>
                <span className="shrink-0 text-right text-sm tabular-nums text-ink-soft"><b className="block text-base text-ink">Lv.{r.level}</b>{r.xp} 경험치</span>
              </li>
            );
          })}
        </ol>
      )}

      <p className="mt-5 rounded-xl bg-gardenia px-4 py-3 text-xs leading-relaxed text-ink-soft">
        로그인한 회원에게만 보여요(닉네임 · 레벨 · 경험치 · 대표 캐릭터). 운영자는 빠져요. 이름을 빼고 싶으면 <Link href="/me#ranking" className="font-bold text-mocha underline">마이페이지</Link>에서 「레벨 랭킹에 내 이름 숨기기」를 켜 주세요. 이번 달 부문별 순위는 마을 게시판 「명예의 전당」에서 볼 수 있어요.
      </p>
    </PageContainer>
  );
}
