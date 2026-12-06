import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SpaceRoom from '@/components/space/SpaceRoom';
import GameClosed from '@/components/characters/GameClosed';
import { requireGamePage } from '@/lib/auth/game';
import { lookKey } from "@/lib/characters/model";
import { readLooks, readSteps, readVillage, spaceCharacter } from '@/lib/space/store';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '같이 공부하기 — ClassFlow', robots: { index: false } };

// 같이 공부하기 마을 (GAME-31). 열어 둔 사람만(GAME-46). 프로필에 정해 둔 대표 캐릭터로 바로 들어간다.
export default async function SpacePage() {
  const check = await requireGamePage('/space');
  const { open, state } = check;
  const admin = check.access === 'admin';
  if (state === 'paused' || state === 'banned' || state === 'setup') return <GameClosed state={state} next="/space" />;
  if (!open) notFound();
  const [me, village, steps] = await Promise.all([spaceCharacter(), readVillage(admin), readSteps()]);
  if (!village) return <main className="mx-auto max-w-md px-6 py-20 text-sm text-mocha-deep" role="alert">마을 그림을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</main>;
  return <SpaceRoom firstLooks={me ? await readLooks([lookKey(me.char, me.costume)]) : {}} village={village} steps={steps} />;
}
