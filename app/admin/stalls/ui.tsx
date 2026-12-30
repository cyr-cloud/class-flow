'use client';
// 입점 신청 처리 버튼(GAME-309). 취소와 전달은 한 번 더 확인한다
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { StallStatus } from '@/lib/space/stallModel';
import { handleStall, type StallAct } from './actions';

const button = 'rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-40';
export function StallButtons({ id, status }: { id: number; status: StallStatus }) {
  const router = useRouter(), [text, setText] = useState(''), [rule, setRule] = useState(false), [message, setMessage] = useState(''), [pending, start] = useTransition();
  if (status !== 'wait' && status !== 'ok') return null;
  const run = (act: StallAct, ask?: string) => { if (ask && !window.confirm(ask)) return; setMessage(''); start(async () => { const r = await handleStall(id, act).catch(() => null); setMessage(r?.message ?? '처리하지 못했어요.'); if (r?.ok) router.refresh(); }); };
  return (
    <div className="mt-3 grid gap-2">
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} aria-label={status === 'wait' ? '돌려보내는 이유' : '취소 이유 또는 물건 이름'} placeholder={status === 'wait' ? '돌려보낼 때 이유(학생에게 보여요)' : '전달할 때는 상점에 올린 의상이나 탈것 이름, 취소할 때는 이유'} className="w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
      <div className="flex flex-wrap items-center gap-2">
        {status === 'wait' ? <>
          <button type="button" disabled={pending} onClick={() => run({ do: 'ok' })} className={`${button} border-mocha bg-mocha text-white`}>승인</button>
          <button type="button" disabled={pending} onClick={() => run({ do: 'no', reason: text })} className={`${button} border-line-strong`}>돌려보내기</button>
        </> : <>
          <button type="button" disabled={pending} onClick={() => run({ do: 'deliver', ref: text }, '만든 사람과 예약한 사람에게 보낼까요?')} className={`${button} border-mocha bg-mocha text-white`}>전달하기</button>
          <button type="button" disabled={pending} onClick={() => run({ do: 'cancel', reason: text, rule }, '취소하고 예약한 사람에게 발자국을 모두 돌려줄까요? 되돌릴 수 없어요.')} className={`${button} border-line-strong`}>취소하고 환불</button>
          <label className="flex items-center gap-1.5 text-xs text-ink-soft"><input type="checkbox" checked={rule} onChange={(e) => setRule(e.target.checked)} />약속을 어긴 물건(두 번이면 신청이 막혀요)</label>
        </>}
        {message && <span role="status" className="text-sm font-medium text-mocha-deep">{message}</span>}
      </div>
    </div>
  );
}
