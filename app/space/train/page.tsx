import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import GameClosed from '@/components/characters/GameClosed';
import TrainRoom from '@/components/space/TrainRoom';
import { requireGamePage } from '@/lib/auth/game';
import { readTrain } from '@/lib/space/train';
import { characterFiles } from '@/lib/characters/files';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '훈련장 · 파이썬 훈련 — ClassFlow', robots: { index: false } };

// 중세 왕국 훈련장 파이썬 단계형 훈련(GAME-88, 2026-12-03). 마을 훈련장에서 E로 들어온다. 마을과 같은 사람만 연다.
export default async function TrainPage() {
  const { open, state, userId } = await requireGamePage('/space/train');
  if (state === 'paused' || state === 'banned' || state === 'setup') return <GameClosed state={state} next="/space/train" />;
  if (!open || !userId) notFound();
  const train = await readTrain();
  if (!train) return <main className="page-shell page-narrow py-20 text-sm text-mocha-deep" role="alert">훈련장을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</main>;
  // 실제 치즈 기사 그림을 쓴다(GAME-117, 2026-12-07 사용자 「SVG 고양이는 없애고 실제 npc-knight 그림을 쓴다」). 권한 확인 뒤 서버에서 서명하고 이 그림 주소만 보낸다.
  const files = await characterFiles();
  // GAME-118 (2026-12-07 사용자 「이미 푼건 내가 제출했던 답안을 그대로 유지해주면 좋겠는데」). 계정 변경 시 메모리 답안도 새로 시작한다.
  return <TrainRoom key={userId} userId={userId} first={train} knightUrl={files?.url.get('space/npc-knight.webp')} />;
}
