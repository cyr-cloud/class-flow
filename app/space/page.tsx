import type { Metadata, Viewport } from 'next';
import { tabMetadata } from '@/lib/share/tabs';
import { notFound } from 'next/navigation';
import SpaceRoom from '@/components/space/SpaceRoom';
import GameClosed from '@/components/characters/GameClosed';
import { requireGamePage } from '@/lib/auth/game';
import { lookKey } from "@/lib/characters/model";
import { readLooks, readSteps, readVillage, spaceCharacter } from '@/lib/space/store';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = tabMetadata('village', '같이 공부하기 — ClassFlow');
// 마을은 지도 확대(+/−·두 손가락)만 쓴다. 페이지 자체가 확대되면 버튼이 화면 밖으로 밀린다(2026-12-09 사용자 휴대폰 캡처)
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1 };

// 같이 공부하기 마을 (GAME-31). 열어 둔 사람만(GAME-46). 프로필에 정해 둔 대표 캐릭터로 바로 들어간다.
export default async function SpacePage() {
  const check = await requireGamePage('/space');
  const { open, state } = check;
  const admin = check.access === 'admin';
  if (state === 'paused' || state === 'banned' || state === 'setup') return <GameClosed state={state} next="/space" />;
  if (!open) notFound();
  const [me, steps] = await Promise.all([spaceCharacter(), readSteps()]);
  const village = await readVillage(admin || !!me?.spaces.includes('golmok'));
  if (!village) return <main className="page-shell page-narrow py-20 text-sm text-mocha-deep" role="alert">마을 그림을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</main>;
  return <SpaceRoom firstLooks={me ? await readLooks([lookKey(me.char, me.costume)], admin) : {}} village={village} steps={steps} />;
}
