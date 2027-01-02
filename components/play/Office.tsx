'use client';
// 오피스 안의 레크레이션 (CLS-148): 벽 점수판, 학생 창, 대표 자리에 앉은 강사의 진행 창. 마을 서버는 쓰지 않는다
import { useEffect, useState } from 'react';
import { TEAM_QUIZ_BOARD_SPOT } from '@/lib/space/office';
import Board from './Board';
import Host from './Host';
import Student from './Student';
import { usePlay } from './usePlay';
import styles from './Play.module.css';

/** 마을에 있는 동안 열린 판이 있는지 본다. 오피스에서는 6초, 다른 곳에서는 15초마다 */
export function useOfficePlay(near: boolean, on: boolean): string | null {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    if (!on) return;
    let alive = true;
    const look = () => { if (document.visibilityState === 'visible') fetch('/api/play/office', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => { if (alive && d) setCode(typeof d.code === 'string' ? d.code : null); }).catch(() => {}); };
    const first = setTimeout(look, 0), t = setInterval(look, near ? 6000 : 15000);
    return () => { alive = false; clearTimeout(first); clearInterval(t); };
  }, [near, on]);
  return on ? code : null;
}
/** 오피스 밖에 있는 사람에게: 누르면 바로 오피스로 간다 */
export function OfficeCall({ onGo }: { onGo: () => void }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return <div className={styles.wrap}><div className={styles.call} role="status"><b>🎮 오피스에서 팀 게임이 열렸어요!</b><span className={styles.pair}><button type="button" className={styles.main} onClick={onGo}>🏢 오피스로 가기</button><button type="button" className={styles.ghost} onClick={() => setHidden(true)}>나중에</button></span></div></div>;
}
export function OfficeWall({ code }: { code: string }) {
  const { view } = usePlay(code);
  if (!view || view.step.at === 'lobby') return null;
  return <div className={styles.wall} style={{ left: TEAM_QUIZ_BOARD_SPOT.left, top: TEAM_QUIZ_BOARD_SPOT.top, width: TEAM_QUIZ_BOARD_SPOT.width }}><p>🏆 팀 점수판</p><Board view={view} /></div>;
}
export function OfficePanel({ code, name, zone, boss, teacher }: { code: string; name: string; /** 서 있는 팀 구역 번호 */ zone: string | null; /** 대표 자리에 앉은 강사 */ boss: boolean; /** 아직 앉지 않은 강사에게 진행 방법을 알린다 */ teacher: boolean }) {
  const [host, setHost] = useState<{ code: string; host: string } | null>(null), [folded, setFolded] = useState(false), [error, setError] = useState('');
  const team = zone ? Number(zone) - 1 : null, leading = boss && host?.code === code;
  async function lead() {
    const r = await fetch('/api/play/office', { method: 'POST' }).catch(() => null), d = r ? await r.json().catch(() => null) : null;
    if (r?.ok && d?.host) { setHost(d); setError(''); } else setError(d?.message ?? '연결하지 못했어요.');
  }
  if (folded) return <div className={styles.wrap}><button type="button" className={styles.fold} onClick={() => setFolded(false)}>🎮 팀 게임 펼치기</button></div>;
  return (
    <div className={styles.wrap} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <button type="button" className={styles.ghost} onClick={() => setFolded(true)}>접기</button>
      {leading ? <Host seat code={code} host={host.host} joinUrl={`${location.origin}/play/${code}`} backHref="/space" /> : boss ? <div className={styles.seat}><p className={styles.lead}>🎮 오피스에 팀 게임이 열려 있어요.</p><button type="button" className={styles.main} onClick={() => void lead()}>여기서 진행하기</button>{error && <p role="alert" className={styles.error}>{error}</p>}</div> : <>{teacher && <p className={styles.hint}>강사는 대표 자리에 앉으면 여기서 진행할 수 있어요.</p>}<Student compact code={code} name={name} team={team} /></>}
    </div>
  );
}
