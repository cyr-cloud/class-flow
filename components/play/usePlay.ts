'use client';
// 레크레이션 화면이 같이 쓰는 것: 상태 받기, 시계, 명령 보내기 (CLS-148)
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlayView } from '@/lib/play/model';

export async function playPost(code: string, headers: Record<string, string>, body: unknown): Promise<string | null> {
  try {
    const r = await fetch(`/api/play/${code}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
    return r.ok ? null : ((await r.json().catch(() => null)) as { message?: string } | null)?.message ?? '잠시 뒤 다시 해 주세요.';
  } catch { return '연결이 끊겼어요. 잠시 뒤 다시 해 주세요.'; }
}

/** 1.2초마다 상태를 읽는다. 시계는 서버 시각에 맞춘다 */
export function usePlay(code: string, host?: string, me?: string) {
  const [view, setView] = useState<PlayView | null>(null);
  const [gone, setGone] = useState('');
  const [clock, setClock] = useState(0);
  const offset = useRef(0), busy = useRef(false);
  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const r = await fetch(`/api/play/${code}`, { headers: host ? { 'x-play-host': host } : me ? { 'x-play-me': me } : {}, cache: 'no-store' });
      const data = await r.json();
      if (r.ok) { offset.current = (data as PlayView).now - Date.now(); setClock(Date.now() + offset.current); setView((old) => (old && old.rev > (data as PlayView).rev ? old : (data as PlayView))); setGone(''); }
      else if (r.status === 404 || r.status === 403) setGone((data as { message?: string }).message ?? '끝났어요.');
    } catch { /* 잠깐 끊긴 것은 다음에 다시 읽는다 */ } finally { busy.current = false; }
  }, [code, host, me]);
  useEffect(() => {
    const first = setTimeout(load, 0), poll = setInterval(load, 1200), tick = setInterval(() => setClock(Date.now() + offset.current), 200);
    return () => { clearTimeout(first); clearInterval(poll); clearInterval(tick); };
  }, [load]);
  // 3초를 다 세는 순간 문제를 바로 읽는다
  const startsAt = view?.step.at === 'ask' ? view.startsAt : 0;
  useEffect(() => {
    const wait = startsAt - (Date.now() + offset.current) - 250;
    if (!startsAt || wait <= 0) return;
    const t = setTimeout(load, wait);
    return () => clearTimeout(t);
  }, [startsAt, load]);
  const ready = view && view.step.at === 'ask' ? Math.ceil((view.startsAt - clock) / 1000) : 0;
  const left = view && view.step.at === 'ask' ? Math.max(0, Math.ceil((view.endsAt - Math.max(clock, view.startsAt)) / 1000)) : 0;
  return { view, gone, load, ready: Math.max(0, ready), left };
}
