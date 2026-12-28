'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { reviewShowcase, type ShowcaseResult } from './actions';

const buttonClass = 'rounded-lg border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-40';

function useRun() {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [pending, start] = useTransition();
  const run = (job: () => Promise<ShowcaseResult>) => start(async () => {
    const r = await job().catch(() => null);
    setMessage(r?.message ?? '처리하지 못했어요. 다시 눌러 주세요.');
    if (r?.ok) router.refresh();
  });
  return { message, pending, run };
}

export function ReviewButtons({ postId, state }: { postId: string; state: string }) {
  const { message, pending, run } = useRun();
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {state !== 'shown' && (
        <button type="button" disabled={pending} onClick={() => run(() => reviewShowcase({ postId, show: true }))} className={`${buttonClass} border-ink bg-ink text-white hover:bg-mocha-deep`}>승인하고 아지트에 공개</button>
      )}
      {state !== 'declined' && (
        <button type="button" disabled={pending} onClick={() => run(() => reviewShowcase({ postId, show: false }))} className={`${buttonClass} border-line-strong text-ink-soft hover:border-mocha`}>{state === 'shown' ? '아지트 공개 내리기' : '공개하지 않기'}</button>
      )}
      <span role="status" className="text-xs text-mute">{message}</span>
    </div>
  );
}
