"use client";

// 그림으로 말해요(GAME-253) 공용 그림: 선 그리기 · 꼴등 얼굴 낙서.
// 선 좌표는 0~1000 정수(그림판 한 변). 얼굴 낙서는 눈 가운데를 기준으로 한 정사각 칸(눈 사이의 3배)에 그린다.
import { eyesFor, MOTION_SHIFT, type DecoMotion, type Eyes } from "@/lib/space/decoEyes";
import { useStandEyes } from "./DecoLayer";
import styles from "./DecoLayer.module.css";

export interface Stroke { p: number[]; c: number; w: number }
export const DOODLE_COLORS = ["#262626", "#e5484d", "#f5a524", "#f7d23e", "#46a758", "#3e8ed0", "#8e4ec6", "#a47864", "#ff8fb1", "#ffffff"];
export const DOODLE_WIDTHS = [4, 9, 18, 34];
/** 얼굴 낙서 칸: 눈 사이의 몇 배 크기, 눈에서 아래로 얼마(눈 사이 단위) */
export const DOODLE_SIZE = 3, DOODLE_DOWN = 0.25;

const pathOf = (p: number[]) => (p.length === 2 ? `M${p[0]} ${p[1]}l0.1 0` : `M${p[0]} ${p[1]}` + Array.from({ length: p.length / 2 - 1 }, (_, i) => `L${p[2 + i * 2]} ${p[3 + i * 2]}`).join(""));

/** 선 묶음을 0~1000 칸 SVG로 */
export function StrokeSvg({ strokes, className, style }: { strokes: readonly Stroke[]; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 1000 1000" className={className} style={style} aria-hidden="true">
      {strokes.map((s, i) => <path key={i} d={pathOf(s.p)} fill="none" stroke={DOODLE_COLORS[s.c] ?? "#262626"} strokeWidth={DOODLE_WIDTHS[s.w] ?? 9} strokeLinecap="round" strokeLinejoin="round" />)}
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
