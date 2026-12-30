"use client";

// 유니크 스킬(GAME-332, 2026-12-30 사용자 「유코랑 테리도 유니크 스킬 더 화려하게 추가해줘 광범위하게 효과 뿌려지도록 유니크니까」).
// 전설 스킬과 달리 땅에 크게 펼쳐지는 층(WideGround, 마을 좌표)과 화면 전체를 덮는 층(WideSky)을 쓴다. 누르는 데는 방해되지 않는다
import type { SkillKind } from "@/lib/space/skills";
import styles from "./WideFx.module.css";

export interface Wide { id: number; pid: string; kind: SkillKind; x: number; y: number }
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const at = (deg: number, r: number) => `${(500 + Math.cos((deg * Math.PI) / 180) * r).toFixed(1)} ${(500 + Math.sin((deg * Math.PI) / 180) * r).toFixed(1)}`;
/** 꼭짓점 n개를 step칸씩 건너 잇는 별 */
const star = (n: number, step: number, r: number) => `M${seq(n).map((i) => at(-90 + (360 / n) * i * step, r)).join("L")}Z`;
const CODE = "{ } < / > ( ) = > [ ] ; # + & & | | ! = { } < / > ( ) = > [ ] ; # + ";
const GLYPHS = ["{ }", "</>", "( )", "=>", "[ ]", "#", "&&", "+1", ";", "!="];
/** 갈라진 땅: 한가운데서 뻗어 나가는 꺾인 금 */
const crack = (deg: number, long: number) => `M500 500L${at(deg - 5, long * 0.22)}L${at(deg + 6, long * 0.45)}L${at(deg - 4, long * 0.7)}L${at(deg + 2, long)}M${at(deg + 6, long * 0.45)}L${at(deg + 22, long * 0.62)}`;

export function WideGround({ fx }: { fx: Wide }) {
  if (fx.kind === "starlight") return (
    <span className={styles.ground} style={{ left: fx.x, top: fx.y }} aria-hidden="true">
      <svg className={styles.circle} viewBox="0 0 1000 1000">
        <defs><path id={`code${fx.id}`} d="M500 90A410 410 0 1 1 499 90" /></defs>
        <circle cx="500" cy="500" r="470" className={styles.disc} />
        <g className={styles.turn}><circle cx="500" cy="500" r="468" /><circle cx="500" cy="500" r="446" /><circle cx="500" cy="500" r="372" /><text><textPath href={`#code${fx.id}`} textLength="2540">{CODE}{CODE}</textPath></text></g>
        <g className={styles.turnBack}><path d={star(8, 3, 366)} /><circle cx="500" cy="500" r="236" />{seq(8).map((i) => <circle key={i} className={styles.dot} cx={at(-90 + i * 45, 366).split(" ")[0]} cy={at(-90 + i * 45, 366).split(" ")[1]} r="17" />)}</g>
        <g className={styles.turn}><path d={star(5, 2, 230)} /><circle cx="500" cy="500" r="96" /></g>
      </svg>
      <i className={styles.wave} data-tone="gold" /><i className={styles.wave} data-tone="gold" /><i className={styles.wave} data-tone="gold" />
    </span>
  );
  return (
    <span className={styles.ground} style={{ left: fx.x, top: fx.y }} aria-hidden="true">
      <svg className={styles.cracks} viewBox="0 0 1000 1000">{seq(9).map((i) => <path key={i} d={crack(i * 40 + 12, 330 + (i * 67) % 130)} />)}</svg>
      <i className={styles.wave} /><i className={styles.wave} /><i className={styles.wave} /><i className={styles.wave} />
      <span className={styles.dust}>{seq(14).map((i) => <i key={i} style={{ "--dx": `${Math.round(Math.cos((i * 360 / 14 * Math.PI) / 180) * 460)}px`, "--dy": `${Math.round(Math.sin((i * 360 / 14 * Math.PI) / 180) * 215)}px` } as React.CSSProperties} />)}</span>
    </span>
  );
}

export function WideSky({ fx }: { fx: Wide }) {
  if (fx.kind === "starlight") return (
    <div className={styles.sky} data-kind="starlight" aria-hidden="true">
      <span className={styles.rays} />
      {seq(26).map((i) => <i key={i} className={styles.meteor} style={{ left: `${(i * 37) % 118 - 4}%`, "--s": 0.6 + ((i * 7) % 10) / 9, animationDelay: `${0.5 + ((i * 53) % 100) / 28}s` } as React.CSSProperties} />)}
      {seq(16).map((i) => <b key={i} className={styles.glyph} style={{ left: `${(i * 61) % 96 + 2}%`, fontSize: 18 + ((i * 11) % 5) * 7, animationDelay: `${0.8 + ((i * 29) % 100) / 32}s` }}>{GLYPHS[i % GLYPHS.length]}</b>)}
      {seq(22).map((i) => <i key={`t${i}`} className={styles.twinkle} style={{ left: `${(i * 43) % 100}%`, top: `${(i * 59) % 92}%`, animationDelay: `${((i * 17) % 20) / 10}s` }}>✦</i>)}
      <strong className={styles.title}>태초의 별빛</strong>
    </div>
  );
  return (
    <div className={styles.sky} data-kind="quake" aria-hidden="true">
      <span className={styles.lines} />
      {["M60 0L22 120L52 128L8 270L84 104L50 98L92 0Z", "M40 0L64 92L38 100L70 236L10 82L34 76L12 0Z", "M70 0L30 108L58 116L26 220L96 92L62 86L100 0Z"].map((d, i) => <svg key={i} className={styles.bolt} viewBox="0 0 110 280" style={{ left: ["12%", "70%", "43%"][i], animationDelay: `${0.7 + i * 0.32}s` }}><path d={d} /></svg>)}
      {seq(18).map((i) => <i key={i} className={styles.rock} style={{ left: `${(i * 41) % 98 + 1}%`, "--h": `${-34 - (i * 23) % 40}vh`, "--r": `${(i % 2 ? 1 : -1) * (220 + (i * 37) % 200)}deg`, "--k": 0.6 + (i % 5) * 0.22, animationDelay: `${0.72 + (i % 6) * 0.07}s` } as React.CSSProperties} />)}
      <strong className={styles.title}>천하장사!</strong>
    </div>
  );
}
