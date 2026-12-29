'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

// 마이페이지 「레벨 랭킹에 이름 숨기기」 (GAME-144). 켜면 랭킹에서 빠지고 내 등수만 나에게 보인다
export default function RankingHideToggle({ initial }: { initial: boolean }) {
  const router = useRouter();
  const [hidden, setHidden] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function toggle() {
    const next = !hidden;
    setBusy(true); setMessage('');
    try {
      const r = await fetch('/api/profile/ranking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hidden: next }) });
      if (!r.ok) throw new Error(((await r.json().catch(() => null)) as { message?: string } | null)?.message ?? '바꾸지 못했어요.');
      setHidden(next);
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '바꾸지 못했어요.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
        <input type="checkbox" role="switch" checked={hidden} disabled={busy} onChange={() => void toggle()} className="h-4 w-4 accent-mocha" />
        레벨 랭킹에 내 이름 숨기기
      </label>
      <span className="text-xs text-mute">{hidden ? '지금 숨겨져 있어요. 내 등수는 나에게만 보여요.' : '로그인한 회원에게 닉네임, 레벨, 대표 캐릭터가 보여요.'}</span>
      {message && <p role="alert" className="basis-full text-sm text-mocha-deep">{message}</p>}
    </div>
  );
}
