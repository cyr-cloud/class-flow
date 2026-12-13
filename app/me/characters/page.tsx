import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import CharacterRoom from '@/components/characters/CharacterRoom';
import CostumeVote from '@/components/characters/CostumeVote';
import GameClosed from '@/components/characters/GameClosed';
import { requireGamePage } from '@/lib/auth/game';
import { characterFiles } from '@/lib/characters/files';
import { OWNER_IDS, PREVIEW_OWNED, forSale, hideLocked, nextCollection } from '@/lib/characters/model';
import { levelOf } from '@/lib/footprints/level';
import { readFootprints } from '@/lib/footprints/store';
import { onlyOpened, readCharacters, readEgg, readHoldings } from '@/lib/characters/store';
import { earthShopPrice } from '@/lib/space/spiritBlessing';
import { readEarthDiscount } from '@/lib/space/shop';
import { readNest } from '@/lib/space/nest';
import { PET_FILES, PET_STAGE_FILES } from '@/lib/space/pets';
import PageContainer from '@/components/PageContainer';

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
  const [holdings, egg, shared, steps, nest, earthDiscount] = await Promise.all([readHoldings(), start ? readEgg() : null, characterFiles(), start ? readFootprints() : null, readNest(), start ? readEarthDiscount() : false]);
  const pricedRoster = (roster: Parameters<typeof hideLocked>[0]) => earthDiscount
    ? roster.map((character) => forSale(character.id) && Number(character.price) > 0
      ? { ...character, price: String(earthShopPrice(Number(character.price))) } : character)
    : roster;
  const guide = shared?.url.get('space/npc-wood.webp');
  // 펫 컬렉션(GAME-82): 드래곤 그림이 올라가 있을 때만 상위 탭을 보인다. 미리보기에서도 실제 내 드래곤
  const petImages = Object.fromEntries([...PET_FILES, ...PET_STAGE_FILES].flatMap((n) => { const u = shared?.url.get(`space/${n}.webp`); return u ? [[n, u]] : []; }));
  const pets = PET_FILES.every((n) => petImages[n]) ? { nest, images: petImages } : undefined;
  // 가입 첫날은 강사 전용 캐릭터(유코)를 빼고 학생과 똑같이 보인다
  // 미리보기도 주인이 정해진 캐릭터(101 테리)는 내가 주인일 때만
  const owned = start ? (holdings?.owned ?? []).filter((id) => !holdings?.staff.includes(id)) : [...PREVIEW_OWNED, ...(holdings?.owned ?? []).filter((id) => OWNER_IDS.includes(id))];
  const all = start && !holdings ? null : await readCharacters(owned, holdings?.costumes, !start, admin ? holdings?.owned : [], admin);
  const files = all && start ? onlyOpened(all, owned) : all;
  // 다음에 열릴 컬렉션 안내(학생 화면만). 학생에게는 안 열린 컬렉션 명단을 보내지 않으므로 서버에서 이름과 레벨만 고른다
  const next = all && start ? nextCollection(all.roster, owned) : null;
  // 의상 인기투표(GAME-110): 열린 컬렉션 캐릭터만 이름·그림을 넘긴다(안 열린 쪽은 「비밀 캐릭터」)
  const voteNames = files && holdings ? Object.fromEntries(files.roster.map((c) => [c.id, { name: c.name, job: c.job, image: files.images[c.id] }])) : null;
  return (
    <PageContainer className="pt-8 pb-20">
      <div className="flex flex-wrap justify-between gap-3 text-sm text-mute">
        <Link href="/me" className="hover:text-mocha">← 마이페이지</Link>
        {admin && <Link href={start ? '/me/characters' : '/me/characters?view=start'} className="hover:text-mocha">{start ? '모은 모습 미리보기' : '가입 첫날 해 보기'}</Link>}
      </div>
      {files ? (
        <CharacterRoom roster={hideLocked(pricedRoster(files.roster), new Set(owned))} images={files.images} held={files.held} walks={files.walks} dances={files.dances} videos={files.videos} backgrounds={files.backgrounds} owned={owned} costumes={files.costumes} guide={guide} avatar={holdings?.avatar ?? (start ? undefined : holdings?.staff[0])} real={start && holdings ? { signupOpened: holdings.signupOpened, egg, admin, level: levelOf(steps?.earned ?? 0).level, footprints: steps?.balance ?? 0 } : undefined} pets={pets} next={next} />
      ) : (
        <p role="alert" className="mt-6 text-sm text-mocha-deep">캐릭터 그림을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>
      )}
      {voteNames && <CostumeVote names={voteNames} />}
    </PageContainer>
  );
}
