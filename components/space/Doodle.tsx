"use client";

// 그림으로 말해요(GAME-253) 공용 그림: 선 그리기 · 꼴등 얼굴 낙서.
// 선 좌표는 0~1000 정수(그림판 한 변). 얼굴 낙서는 눈 가운데를 기준으로 한 정사각 칸(눈 사이의 3배)에 그린다.
import { eyesFor, MOTION_SHIFT, type DecoMotion, type Eyes } from "@/lib/space/decoEyes";
import { useStandEyes } from "./DecoLayer";
import styles from "./DecoLayer.module.css";
import { DOODLE_STICKERS, STICKER_SIZES } from "./DoodleStickers";

/** 선 하나 또는 스티커 하나(k: 스티커 번호, p는 가운데 한 점, w는 크기). i: 지우개가 가리키는 이름 */
export interface Stroke { p: number[]; c: number; w: number; k?: number; i?: string; /** 스티커를 붙인 뒤 바꾼 크기 · 기울기 */ s?: number; r?: number }
export const stickerSize = (s: Stroke) => s.s ?? STICKER_SIZES[s.w] ?? 210;
export const DOODLE_COLORS = ["#262626", "#e5484d", "#f5a524", "#f7d23e", "#46a758", "#3e8ed0", "#8e4ec6", "#a47864", "#ff8fb1", "#ffffff"];
export const DOODLE_WIDTHS = [4, 9, 18, 34];
/** 얼굴 낙서 칸: 눈 사이의 몇 배 크기, 눈에서 아래로 얼마(눈 사이 단위) */
export const DOODLE_SIZE = 3, DOODLE_DOWN = 0.25;

const pathOf = (p: number[]) => (p.length === 2 ? `M${p[0]} ${p[1]}l0.1 0` : `M${p[0]} ${p[1]}` + Array.from({ length: p.length / 2 - 1 }, (_, i) => `L${p[2 + i * 2]} ${p[3 + i * 2]}`).join(""));

/** 지우개 반지름(그림판 1000 칸 가운데) */
export const ERASER_SIZES = [18, 32, 55, 90];
/** 지우개가 닿은 선 · 스티커인가. 선은 한 획이 짧게 나뉘어 저장돼 닿은 토막만 지워진다 */
export function eraserHits(s: Stroke, x: number, y: number, r: number) {
  const p = s.p;
  if (s.k !== undefined) return Math.hypot(p[0] - x, p[1] - y) < r + stickerSize(s) * 0.36;
  const reach = r + (DOODLE_WIDTHS[s.w] ?? 9) / 2;
  if (p.length === 2) return Math.hypot(p[0] - x, p[1] - y) < reach;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((x - p[i]) * dx + (y - p[i + 1]) * dy) / len)) : 0;
    if (Math.hypot(p[i] + dx * t - x, p[i + 1] + dy * t - y) < reach) return true;
  }
  return false;
}

/** 고른 것들을 옮긴다(그림판 밖으로는 안 나간다). chat-server/draw.mjs의 shiftBy와 같다 */
export function shiftBy(list: readonly Stroke[], ids: readonly string[], dx: number, dy: number) {
  const want = new Set(ids), hit = list.filter((l) => l.i && want.has(l.i));
  if (!hit.length) return null;
  const xs = hit.flatMap((l) => l.p.filter((_, i) => i % 2 === 0)), ys = hit.flatMap((l) => l.p.filter((_, i) => i % 2 === 1));
  const x = Math.round(Math.max(-Math.min(...xs), Math.min(1000 - Math.max(...xs), dx))), y = Math.round(Math.max(-Math.min(...ys), Math.min(1000 - Math.max(...ys), dy)));
  return { dx: x, dy: y, list: list.map((l) => (l.i && want.has(l.i) ? { ...l, p: l.p.map((v, i) => v + (i % 2 ? y : x)) } : l)) };
}

/** 되돌릴 수 있게 떼어 둔 것: 그림과, 바로 아래 있던 그림의 이름(맨 아래면 null) */
export interface Taken { line: Stroke; at: string | null }
export const takeOut = (list: readonly Stroke[], ids: readonly string[]): Taken[] => list.flatMap((line, k) => (line.i && ids.includes(line.i) ? [{ line, at: list[k - 1]?.i ?? null }] : []));
/** 떼어 둔 것을 있던 자리에 되돌린다. chat-server/draw.mjs의 putBack과 같다 */
export function putBack(list: readonly Stroke[], items: readonly Taken[]) {
  const out = [...list];
  for (const { line, at } of items) {
    if (line.i && out.some((l) => l.i === line.i)) continue;
    const k = at === null ? 0 : out.findIndex((l) => l.i === at) + 1;
    out.splice(at !== null && !k ? out.length : k, 0, line);
  }
  return out;
}

/** 선 묶음을 0~1000 칸 SVG로 */
export function StrokeSvg({ strokes, className, style }: { strokes: readonly Stroke[]; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 1000 1000" className={className} style={style} aria-hidden="true">
      {strokes.map((s, i) => s.k !== undefined ? DOODLE_STICKERS[s.k] && <g key={i} transform={`translate(${s.p[0]} ${s.p[1]}) rotate(${s.r ?? 0}) scale(${stickerSize(s) / 100}) translate(-50 -50)`}>{DOODLE_STICKERS[s.k].art}</g> : <path key={i} d={pathOf(s.p)} fill="none" stroke={DOODLE_COLORS[s.c] ?? "#262626"} strokeWidth={DOODLE_WIDTHS[s.w] ?? 9} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
}

/** 캐릭터 그림(폭 1) 위 낙서 칸의 자리: 가운데(폭 단위)와 한 변 */
export function doodleBox(eyes: Eyes, motion: DecoMotion = "stand") {
  const e = eyesFor(eyes, motion);
  return { cx: e.cx, cy: e.cy + DOODLE_DOWN * e.d, size: DOODLE_SIZE * e.d };
}

function DoodleOn({ strokes, eyes, motion, className }: { strokes: readonly Stroke[]; eyes: Eyes; motion: DecoMotion; className?: string }) {
  const b = doodleBox(eyes, motion), h = MOTION_SHIFT[motion].h;
  return (
    <span className={`${styles.layer} ${className ?? ""}`} style={{ aspectRatio: `1 / ${h}` }} aria-hidden="true">
      <StrokeSvg strokes={strokes} style={{ position: "absolute", left: `${b.cx * 100}%`, top: `${(b.cy / h) * 100}%`, width: `${b.size * 100}%`, aspectRatio: "1", transform: "translate(-50%, -50%)", overflow: "visible" }} />
    </span>
  );
}

/** 마을의 한 사람 얼굴 낙서(꼴등 벌칙, 6시간). PersonDeco와 같은 동작 클래스를 쓴다 */
export function PersonDoodle({ strokes, stand, hasFront, hasSit, hasFloor, hasRide = false, classes }: { hasRide?: boolean; strokes: readonly Stroke[] | undefined; stand: string | undefined; hasFront: boolean; hasSit: boolean; hasFloor: boolean; classes: { stand: string; front: string; sit: string; floor: string; ride?: string } }) {
  const eyes = useStandEyes(strokes?.length ? stand : undefined);
  if (!strokes?.length || !stand) return null;
  return <>
    <DoodleOn strokes={strokes} eyes={eyes} motion="stand" className={classes.stand} />
    {hasFront && <DoodleOn strokes={strokes} eyes={eyes} motion="front" className={classes.front} />}
    {hasSit && <DoodleOn strokes={strokes} eyes={eyes} motion="sit" className={classes.sit} />}
    {hasRide && <DoodleOn strokes={strokes} eyes={eyes} motion="sit" className={classes.ride} />}
    {hasFloor && <DoodleOn strokes={strokes} eyes={eyes} motion="floor" className={classes.floor} />}
  </>;
}
