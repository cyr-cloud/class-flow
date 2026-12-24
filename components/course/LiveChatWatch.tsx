'use client';
// CLS-106 수업 중 채팅 지켜보기(강사 · 운영자). 학생 화면에 들어가지 않아도 몇 초마다 최근 채팅 100개를 새로 읽는다.
// 읽어도 되는지는 API(/api/chat/day/[dayId]?recent=1 → DB 함수 day_chat_access)가 정한다. 보기 전용 — 여기서는 글을 쓰지 않는다.
import { useEffect, useRef, useState } from 'react';
import { seoulTime, type ChatLine } from '@/lib/course/chatLog';

const EVERY = 5000;

export default function LiveChatWatch({ dayId }: { dayId: string }) {
  const [lines, setLines] = useState<ChatLine[] | null>(null);
  const [live, setLive] = useState(true);
  const [error, setError] = useState('');
  const [at, setAt] = useState('');
  const box = useRef<HTMLOListElement>(null);
  const stick = useRef(true);

  useEffect(() => {
    let stop = false, timer: ReturnType<typeof setTimeout> | undefined;
    const read = async () => {
      if (document.visibilityState === 'visible') {
        try {
          const res = await fetch(`/api/chat/day/${dayId}?recent=1`, { cache: 'no-store' });
          const data = (await res.json()) as { live?: boolean; messages?: ChatLine[]; error?: string };
          if (stop) return;
          if (!res.ok) setError(data.error ?? '채팅을 읽지 못했어요.');
          else { setError(''); setLive(data.live !== false); setLines(data.messages ?? []); setAt(new Date().toISOString()); }
        } catch { if (!stop) setError('연결이 끊겼어요. 잠시 뒤 다시 읽어요.'); }
      }
      if (!stop) timer = setTimeout(read, EVERY);
    };
    void read();
    return () => { stop = true; if (timer) clearTimeout(timer); };
  }, [dayId]);

  // 맨 아래를 보고 있을 때만 새 글을 따라 내려간다
  useEffect(() => { const el = box.current; if (el && stick.current) el.scrollTop = el.scrollHeight; }, [lines]);

  return (
    <div className="rounded-2xl border border-mocha/40 bg-paper">
      <p className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5 text-sm">
        <span className="rounded-full bg-mocha px-2 py-0.5 text-xs font-medium text-white">진행 중</span>
        <b className="text-ink">실시간 수업 채팅</b>
        <span className="text-xs text-mute">{live ? `5초마다 새로 읽어요 · 최근 100개${at ? ` · ${seoulTime(at)} 기준` : ''}` : '지금 진행 중인 수업이 없어요'}</span>
      </p>
      {error && <p role="status" className="px-4 pt-2 text-xs text-mocha-deep">{error}</p>}
      <ol ref={box} aria-live="polite" onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}
        className="max-h-96 overflow-y-auto px-4 py-2 text-sm">
        {lines === null && <li className="py-2 text-mute">불러오는 중…</li>}
        {lines?.length === 0 && <li className="py-2 text-mute">아직 오간 채팅이 없어요.</li>}
        {lines?.map((m, i) => (
          <li key={m.id ?? i} className="py-1">
            <span className={`font-medium ${m.role === 'teacher' ? 'text-mocha-deep' : 'text-ink'}`}>{m.name}</span>
            <span className="ml-1.5 text-xs text-mute">{seoulTime(m.createdAt)}</span>
            <p className="whitespace-pre-wrap break-words text-ink-soft">{m.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
