import Link from 'next/link';
import { GAME_NOTICE } from '@/lib/auth/gameState';

// 캐릭터·마을을 쓸 수 없을 때의 안내 (GAME-46). 점검 중 · 이용 정지 · 가입 마무리 전
export default function GameClosed({ state, next }: { state: keyof typeof GAME_NOTICE; next: string }) {
  const { icon, title, text } = GAME_NOTICE[state];
  return (
    <main className="mx-auto grid w-full max-w-md justify-items-center px-6 py-24 text-center break-keep">
      <span aria-hidden="true" className="text-5xl">{icon}</span>
      <h1 className="mt-5 text-2xl font-bold text-ink">{title}</h1>
      <p className="mt-3 leading-relaxed text-ink-soft">{text}</p>
      <Link href={state === 'setup' ? '/me/nickname?next=' + encodeURIComponent(next) : '/me'} className="mt-7 rounded-full bg-ink px-6 py-3 text-sm font-medium text-white hover:bg-mocha-deep">{state === 'setup' ? '가입 마치러 가기' : '마이페이지로'}</Link>
    </main>
  );
}
