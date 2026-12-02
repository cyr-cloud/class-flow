import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import CharacterRoom from '@/components/characters/CharacterRoom';
import GameClosed from '@/components/characters/GameClosed';
import { requireGamePage } from '@/lib/auth/game';
import { characterFiles } from '@/lib/characters/files';
import { OWNER_IDS, PREVIEW_OWNED, hideLocked } from '@/lib/characters/model';
import { levelOf } from '@/lib/footprints/level';
import { readFootprints } from '@/lib/footprints/store';
import { onlyOpened, readCharacters, readEgg, readHoldings } from '@/lib/characters/store';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '내 캐릭터 — ClassFlow', robots: { index: false } };

// 내 캐릭터 (GAME-25). 열어 둔 사람만(GAME-46).
// 기본은 모은 모습 미리보기(100명과 의상 모두), ?view=start는 실제 기록으로 가입 첫날부터 해 보기(GAME-29).
export default async function MyCharactersPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { open, access, state } = await requireGamePage('/me/characters');
  if (state === 'paused' || state === 'banned' || state === 'setup') return <GameClosed state={state} next="/me/characters" />;
  if (!open) notFound();
  const admin = access === 'admin';
  // 학생은 언제나 실제 기록, 관리자는 미리보기가 기본
  const start = !admin || (await searchParams).view === 'start';
  const [holdings, egg, shared, steps] = await Promise.all([readHoldings(), start ? readEgg() : null, characterFiles(), start ? readFootprints() : null]);
  const guide = shared?.url.get('space/npc-wood.webp');
  // 가입 첫날은 강사 전용 캐릭터(유코)를 빼고 학생과 똑같이 보인다
  // 미리보기도 주인이 정해진 캐릭터(101 테리)는 내가 주인일 때만
  const owned = start ? (holdings?.owned ?? []).filter((id) => !holdings?.staff.includes(id)) : [...PREVIEW_OWNED, ...(holdings?.owned ?? []).filter((id) => OWNER_IDS.includes(id))];
  const all = start && !holdings ? null : await readCharacters(owned, holdings?.costumes, !start, admin ? holdings?.owned : []);
  const files = all && start ? onlyOpened(all, owned) : all;
  return (
    <main className="mx-auto w-full max-w-[1160px] px-5 pt-8 pb-20">
      <div className="flex flex-wrap justify-between gap-3 text-sm text-mute">
        <Link href="/me" className="hover:text-mocha">← 마이페이지</Link>
        {admin && <Link href={start ? '/me/characters' : '/me/characters?view=start'} className="hover:text-mocha">{start ? '모은 모습 미리보기' : '가입 첫날 해 보기'}</Link>}
      </div>
      {files ? (
        <CharacterRoom roster={hideLocked(files.roster, new Set(owned))} images={files.images} held={files.held} walks={files.walks} videos={files.videos} backgrounds={files.backgrounds} owned={owned} costumes={files.costumes} guide={guide} avatar={holdings?.avatar ?? (start ? undefined : holdings?.staff[0])} real={start && holdings ? { signupOpened: holdings.signupOpened, egg, admin, level: levelOf(steps?.earned ?? 0).level, footprints: steps?.balance ?? 0 } : undefined} />
      ) : (
        <p role="alert" className="mt-6 text-sm text-mocha-deep">캐릭터 그림을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>
      )}
    </main>
  );
}
