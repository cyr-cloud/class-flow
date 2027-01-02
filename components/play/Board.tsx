'use client';
// 팀 점수판: 잠깐 뜸 → 오른 점수 → 줄이 위로 올라감 (CLS-148 「판 끝날때마다 보여주는걸로」)
import { useEffect, useState } from 'react';
import { boardOf, type PlayView } from '@/lib/play/model';
import styles from './Play.module.css';

const MEDAL = ['🥇', '🥈', '🥉'];
export default function Board({ view, mine, final = false }: { view: PlayView; mine?: number; final?: boolean }) {
  const moving = view.step.at === 'result', id = moving ? `${view.rev}` : '';
  const [shown, setShown] = useState({ id: '', stage: 0 });
  const stage = !moving ? 2 : shown.id === id ? shown.stage : 0;
  useEffect(() => {
    if (!id) return;
    const a = setTimeout(() => setShown({ id, stage: 1 }), 1400), b = setTimeout(() => setShown({ id, stage: 2 }), 2600);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [id]);
  const rows = boardOf(view.active, view.scores, moving ? view.before : view.scores);
  const old = [...rows].sort((a, b) => a.was - b.was || a.team - b.team), half = Math.ceil(rows.length / 2), slot = new Map((stage === 2 ? rows : old).map((r, i) => [r.team, i]));
  if (!rows.length) return <p className={styles.soft}>아직 들어온 팀이 없어요.</p>;
  return (
    <ol className={styles.board} data-final={final || undefined} style={{ '--n': rows.length, '--half': half } as React.CSSProperties} aria-label="팀 점수판">
      {[...rows].sort((a, b) => a.team - b.team).map((r) => {
        const rank = stage === 2 ? r.rank : r.was, score = stage === 0 ? r.before : r.score, up = stage === 2 ? r.was - r.rank : 0, gain = r.score - r.before;
        return (
          <li key={r.team} style={{ '--i': slot.get(r.team), '--r': slot.get(r.team)! % half, '--c': slot.get(r.team)! < half ? 0 : 1 } as React.CSSProperties} data-top={(rank === 1 && score > 0) || undefined} data-mine={r.team === mine || undefined}>
            <b className={styles.rank}>{score > 0 ? MEDAL[rank - 1] ?? rank : '-'}</b>
            <span className={styles.team}>{view.teams[r.team]}{r.team === mine && <small> 우리 팀</small>}</span>
            {moving && up > 0 && <em className={styles.up}>▲{up}</em>}
            {moving && stage > 0 && gain > 0 && <em className={styles.gain}>+{gain}</em>}
            <strong>{score}<small>점</small></strong>
          </li>
        );
      })}
    </ol>
  );
}
