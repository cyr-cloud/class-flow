'use client';
import { useEffect, useState } from 'react';
import type { RankingRow } from '@/lib/ranking/model';

const MEDAL = ['🥇', '🥈', '🥉'];

// 레벨 랭킹 목록 (GAME-144). 목록은 바로 그리고, 캐릭터 얼굴 그림 주소는 화면이 뜬 뒤에 받아 채운다.
// 서버가 새로 뜨면 캐릭터 그림 주소(1,500여 개)를 서명하느라 몇 초 걸려서, 그걸 기다리지 않게 했다(2026-12-10 사용자 「좀 느린건가?」).
export default function RankingList({ rows }: { rows: RankingRow[] }) {
  const [faces, setFaces] = useState<Record<string, string>>({});
  const keys = [...new Set(rows.flatMap((r) => (r.look ? [r.look] : [])))].sort().join(',');
  useEffect(() => {
    if (!keys) return;
    let alive = true;
    fetch('/api/space/looks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ keys: keys.split(',') }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { looks?: Record<string, { stand?: string }> } | null) => {
        if (alive && body?.looks) setFaces(Object.fromEntries(Object.entries(body.looks).flatMap(([k, v]) => (v?.stand ? [[k, v.stand]] : []))));
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [keys]);

  return (
    <ol aria-label="레벨 랭킹 목록" className="mt-4 grid gap-2">
      {rows.map((r, i) => {
        const img = r.look ? faces[r.look] : undefined;
        return (
          <li key={i} aria-current={r.me ? 'true' : undefined} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${r.me ? 'border-2 border-mocha bg-paper' : r.rank === 1 ? 'bg-[#fff4d6]' : 'bg-cream'}`}>
            <span className="w-9 shrink-0 text-center text-lg font-bold tabular-nums text-ink">{MEDAL[r.rank - 1] ?? r.rank}</span>
            <span aria-hidden="true" className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-gardenia text-sm font-bold text-ink-soft">
              {img
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={img} alt="" className="absolute left-1/2 top-0 w-[150%] max-w-none -translate-x-1/2" />
                : (r.name.trim()[0] ?? '?')}
            </span>
            <b className="min-w-0 flex-1 break-all text-base text-ink">{r.name}{r.me && <span className="ml-2 rounded-full bg-mocha px-2 py-0.5 text-xs text-white">나</span>}</b>
            <span className="shrink-0 text-right text-sm tabular-nums text-ink-soft"><b className="block text-base text-ink">Lv.{r.level}</b>{r.xp} 경험치</span>
          </li>
        );
      })}
    </ol>
  );
}
