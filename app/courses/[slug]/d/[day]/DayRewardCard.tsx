'use client';
// 수업 참여 보상 받기 (CLS-139). 로그인하지 않고 참여했던 학생은 이 브라우저의 참여 기록을 먼저 계정에 이은 뒤 받는다
import { useState } from 'react';
import { footprintsChanged } from '@/lib/footprints/changed';
import { JOINED_KEY, parseJoined } from '@/lib/live/joined';

const TEXT: Record<string, string> = {
  not_joined: '이 계정이나 이 브라우저에서 참여한 기록을 찾지 못했어요. 수업에 들어왔던 기기와 브라우저로 다시 열어 주세요.',
  not_ranked: '이번 보상은 순위 안에 든 분께 드려요. 참여해 줘서 고마워요.',
  login: '로그인이 풀렸어요. 다시 로그인해 주세요.',
  error: '지금은 받지 못했어요. 잠시 뒤 다시 눌러 주세요.',
};

export function DayRewardCard({ dayId, code, amount, top, state }: { dayId: string; code: string; amount: number; top: number | null; state: 'login' | 'open' | 'done' }) {
  const [now, setNow] = useState<string>(state);
  const [busy, setBusy] = useState(false);
  const done = now === 'done' || now === 'paid';
  async function take() {
    setBusy(true);
    const post = (url: string, body: unknown) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    try {
      const mine = parseJoined(localStorage.getItem(JOINED_KEY)).filter((c) => c.code === code);
      if (mine.length) await post('/api/me/class-joins', { action: 'import', items: mine }).catch(() => null);
      const { result } = (await (await post('/api/day-reward', { dayId })).json()) as { result: string };
      setNow(result);
      if (result === 'paid') footprintsChanged();
    } catch { setNow('error'); }
    setBusy(false);
  }
  const button = 'shrink-0 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep disabled:opacity-50';
  return (
    <section aria-label="수업 참여 보상" className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-mocha bg-paper px-5 py-4">
      <span aria-hidden className="text-2xl">🐾</span>
      <div className="min-w-0 flex-1 basis-52">
        <b className="block text-ink">{done ? `참여 보상 발자국 ${amount}개를 받았어요` : `${top ? `참여 랭킹 ${top === 1 ? '1등' : `${top}등까지`}` : '수업 참여'} 보상, 발자국 ${amount}개`}</b>
        <p role="status" className="mt-0.5 text-sm text-ink-soft">{TEXT[now === 'login' && state === 'login' ? '' : now] ?? (done ? '참여해 줘서 고마워요.' : now === 'login' ? '수업에 들어왔던 브라우저에서 로그인하면 받을 수 있어요.' : top ? '순위 안에 든 분은 한 번 받을 수 있어요. 동점이면 같이 받아요.' : '수업에 참여한 분은 한 번 받을 수 있어요.')}</p>
      </div>
      {!done && now !== 'not_ranked' && (now === 'login'
        ? <button type="button" className={button} onClick={() => { location.href = `/login?next=${encodeURIComponent(location.pathname + location.search)}`; }}>로그인하고 받기</button>
        : <button type="button" className={button} disabled={busy} onClick={() => void take()}>{busy ? '받는 중…' : '발자국 받기'}</button>)}
    </section>
  );
}
