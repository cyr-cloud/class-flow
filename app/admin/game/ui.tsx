'use client';
import { useState, useTransition } from 'react';
import { setGameOpen } from './actions';

export default function GameSwitch({ open }: { open: boolean }) {
  const [now, setNow] = useState(open);
  const [message, setMessage] = useState('');
  const [busy, start] = useTransition();
  function flip() {
    if (!confirm(now ? '닫을까요? 회원에게는 점검 중으로 보여요. 모은 캐릭터와 의상은 그대로 있어요.' : '회원 모두에게 캐릭터와 마을을 열까요?')) return;
    start(async () => {
      const r = await setGameOpen(!now);
      if (r.ok) setNow(!now);
      setMessage(r.message);
    });
  }
  return (
    <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-line-strong bg-paper px-5 py-5">
      <p className="min-w-0 flex-1 font-semibold text-ink">{now ? '🌐 회원에게 열려 있어요' : '🔒 지금은 관리자만 쓸 수 있어요'}</p>
      <button type="button" disabled={busy} onClick={flip} className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-mocha-deep disabled:opacity-50">{busy ? '바꾸는 중…' : now ? '닫기' : '회원에게 열기'}</button>
      <p role="status" aria-live="polite" className="w-full text-sm text-mocha-deep empty:hidden">{message}</p>
    </div>
  );
}
