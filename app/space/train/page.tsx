import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import GameClosed from '@/components/characters/GameClosed';
import TrainRoom from '@/components/space/TrainRoom';
import { requireGamePage } from '@/lib/auth/game';
import { readTrain } from '@/lib/space/train';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '훈련장 · 파이썬 훈련 — ClassFlow', robots: { index: false } };

// 중세 왕국 훈련장 파이썬 단계형 훈련(GAME-88, 2026-12-03). 마을 훈련장에서 E로 들어온다. 마을과 같은 사람만 연다.
export default async function TrainPage() {
  const { open, state } = await requireGamePage('/space/train');
  if (state === 'paused' || state === 'banned' || state === 'setup') return <GameClosed state={state} next="/space/train" />;
  if (!open) notFound();
  const train = await readTrain();
  if (!train) return <main className="mx-auto max-w-md px-6 py-20 text-sm text-mocha-deep" role="alert">훈련장을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</main>;
  return <TrainRoom first={train} />;
}
