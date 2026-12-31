'use client';
import { useState, useTransition } from 'react';
import { setLaunch } from './actions';

export function LaunchSwitch({ target, id, status, reports }: { target: 'launch' | 'review'; id: number; status: 'visible' | 'hidden'; reports: number }) {
  const [busy, start] = useTransition(), [note, setNote] = useState('');
  const act = (s: 'visible' | 'hidden') => start(async () => setNote((await setLaunch(target, id, s).catch(() => ({ message: '연결이 끊겼어요.' }))).message));
  const b = 'rounded-lg border border-line-strong px-3 py-1.5 text-xs font-semibold hover:border-mocha hover:text-mocha disabled:opacity-60';
  return <p className="mt-3 flex flex-wrap items-center gap-2">
    {status === 'visible' ? <button type="button" disabled={busy} className={b} onClick={() => act('hidden')}>숨기기</button> : <button type="button" disabled={busy} className={b} onClick={() => act('visible')}>다시 보이기</button>}
    {status === 'visible' && reports > 0 && <button type="button" disabled={busy} className={b} onClick={() => act('visible')}>문제없음(신고 지우기)</button>}
    {note && <span role="status" className="text-xs text-mocha-deep">{note}</span>}</p>;
}
