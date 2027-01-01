"use client";

// 천막 앞 호객꾼 둘(GAME-339). 자리와 말은 lib/space/barkers.ts. 다시 그리지 않고 매 장면 위치와 그림 칸만 옮긴다
import { useEffect, useRef } from "react";
import { pace, paceOf } from "@/lib/space/calm";
import { approach, barkerAt, BARKERS, comeBack, CRY, TOUT, TOUT_NEAR, TOUT_REST, TOUT_TALK, type BarkerMode } from "@/lib/space/barkers";
import type { Spot } from "@/lib/space/world";
import styles from "./Barkers.module.css";

/** me: 말을 걸 사람(집중 중이거나 타고 날면 null을 준다). onPick: 팻말이나 사람을 누르면 천막과 같은 일 */
export default function Barkers({ mode, title, text, board, me, onPick }: { /** 그달의 팻말 판 그림(GAME-359). 없으면 네모 판 */ board?: string; mode: BarkerMode; title: string; text: string; me: () => Spot | null; onPick: () => void }) {
  const els = useRef<(HTMLButtonElement | null)[]>([]), says = useRef<(HTMLSpanElement | null)[]>([]);
  const now = useRef({ me, mode });
  useEffect(() => { now.current = { me, mode }; });
  useEffect(() => {
    const st = BARKERS.map(() => ({ dx: 0, dy: 0, rest: 0, until: 0, line: "", hold: null as Spot | null }));
    let last = performance.now(), n = 0;
    const draw = (t: number) => {
      const ms = t - last, sec = Date.now() / 1000, mine = now.current.me(), m = now.current.mode; last = t;
      BARKERS.forEach((b, i) => {
        const el = els.current[i], s = st[i], pose = barkerAt(b, sec), base = s.hold ?? pose;
        const near = mine ? Math.hypot(mine.x - base.x - s.dx, mine.y - base.y - s.dy) : Infinity;
        // 한 번에 한 사람만 다가온다
        if (mine && !s.hold && near < TOUT_NEAR && t > s.rest && !st.some((o) => o.hold)) { s.hold = { x: pose.x, y: pose.y }; s.until = t + TOUT_TALK; s.rest = t + TOUT_REST; s.line = TOUT[m][n++ % TOUT[m].length]; }
        let { row, col } = pose, left = pose.left, line = pose.call ? CRY[m][Math.floor((sec + b.lag) / 8) % CRY[m].length] : "";
        if (s.hold) {
          const px = s.dx, py = s.dy, talk = t < s.until, move = talk ? !!mine && approach(s.hold, s, mine, ms) : comeBack(s, ms);
          if (move) { const vx = s.dx - px, vy = s.dy - py; row = Math.abs(vx) > Math.abs(vy) ? 0 : vy > 0 ? 1 : 2; col = Math.floor(t / 130) % 4; left = row === 0 && vx < 0; }
          else { [row, col] = b.calls[Math.floor(t / 420) % b.calls.length]; left = false; }
          line = talk ? s.line : "";
          // 제자리로 오면, 오가던 길의 지금 자리와 가까워질 때 다시 이어 걷는다
          if (!talk && !move && Math.hypot(pose.x - s.hold.x, pose.y - s.hold.y) < 6) s.hold = null;
        }
        if (!el) return;
        const x = (s.hold ?? pose).x + s.dx, y = (s.hold ?? pose).y + s.dy, say = says.current[i];
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`; el.style.zIndex = String(line ? 99990 : Math.round(y)); // 말할 때는 천막 팻말보다 앞에
        el.style.setProperty("--c", String(col)); el.style.setProperty("--r", String(row)); el.style.setProperty("--s", `${b.stick[row]}px`); el.dataset.left = String(left); el.dataset.hop = String(row === 3 && col === 3);
        if (say && say.textContent !== line) say.textContent = line;
      });
      return paceOf(els.current);
    };
    return pace(draw);
  }, []);
  return <>{BARKERS.map((b, i) => (
    <button key={b.id} type="button" className={styles.barker} data-far="" ref={(el) => { els.current[i] = el; }} tabIndex={-1} aria-label={`${b.name}: ${title}, ${text}`} onPointerDown={(e) => e.stopPropagation()} onClick={onPick}>
      <i className={styles.shade} /><span className={styles.body}><i className={styles.stick} /><i className={styles.art} style={{ backgroundImage: `url("/space/barker-${b.id}.webp")` }} /></span>
      <span className={styles.sign} data-mode={mode} data-board={board ? "" : undefined} style={board ? { backgroundImage: `url("${board}")` } : undefined}><b>{title}</b><small>{text}</small></span><span className={styles.say} ref={(el) => { says.current[i] = el; }} />
    </button>
  ))}</>;
}
