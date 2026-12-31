"use client";

// 나머지 희귀 스물다섯 명의 스킬 효과(GAME-334, 2026-12-30 사용자 「아까 대로 만들어」): 걸린 한 사람의 머리 위와 둘레에 그린다.
// 튀어 오르고 도는 움직임은 skillMoves.ts, 몸 색은 SpaceRoom.module.css의 data-fx가 맡는다
import type { CSSProperties } from "react";
import type { SkillKind } from "@/lib/space/skills";
import FxPic from "./FxPic";
import base from "./SkillFx.module.css";
import styles from "./GiftFx.module.css";

const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const css = (v: Record<string, string | number>) => v as CSSProperties;
/** 떠오르는 작은 것들 */
const Rise = ({ icons, n = 8 }: { icons: string[]; n?: number }) => <span className={base.petals}>{seq(n).map((i) => <i key={i} style={css({ "--a": `${(i * 37) % 130 - 65}px`, animationDelay: `${i * 0.22}s` })}><FxPic n={icons[i % icons.length]} /></i>)}</span>;
/** 위에서 쏟아지는 것들 */
const Rain = ({ icons, n = 14 }: { icons: string[]; n?: number }) => <span className={styles.rain}>{seq(n).map((i) => <i key={i} style={css({ "--a": `${(i * 53) % 150 - 75}px`, animationDelay: `${(i * 0.19) % 1.6}s` })}><FxPic n={icons[i % icons.length]} /></i>)}</span>;
/** 둘레를 도는 것들 */
const Orbit = ({ icons, n, lap = 2.6, rise = false }: { icons: string[]; n: number; lap?: number; rise?: boolean }) => <span className={styles.orbit} data-rise={rise || undefined}>{seq(n).map((i) => <i key={i} style={css({ animationDuration: `${lap}s`, animationDelay: `${-i * lap / n}s`, "--h": `${rise ? 10 + (i * 29) % 110 : 56}px` })}><FxPic n={icons[i % icons.length]} /></i>)}</span>;
const Say = ({ text, tone, up }: { text?: string; tone: string; up?: boolean }) => (text ? <span className={`${base.bought} ${styles.say}`} data-tone={tone} data-up={up || undefined}>{text}</span> : null);

const DRAW: Partial<Record<SkillKind, (say?: string) => React.ReactNode>> = {
  idea: (say) => <><span className={base.bulb}><FxPic n="bulb" w={62} /></span><Rise icons={["✨", "❗"]} /><Say text={say} tone="gold" /></>,
  sprite: (say) => <><span className={styles.spriteTrack}><FxPic n="spirit" w={58} className={styles.sprite} /></span><Rise icons={["✨", "🍃"]} n={6} /><Say text={say} tone="mint" /></>,
  bless: (say) => <><span className={styles.heaven}><FxPic n="ray" w={190} /></span><Rain icons={["✨", "🕊️", "⭐"]} n={9} /><Say text={say} tone="gold" /></>,
  gold: (say) => <><span className={styles.flash}><FxPic n="burst" w={190} /></span><Rise icons={["🪙", "ingot", "⭐"]} n={9} /><Say text={say} tone="gold" /></>,
  blossom: (say) => <><span className={styles.whirl}><FxPic n="whirl" w={150} /></span><Orbit icons={["🌸", "🌺", "🌸", "💮"]} n={14} lap={1.9} rise /><Say text={say} tone="pink" /></>,
  levelup: () => <><span className={styles.level}><b>LEVEL UP!</b><i>{seq(10).map((i) => <u key={i} style={{ animationDelay: `${0.25 + i * 0.09}s` }} />)}</i></span><Rise icons={["⬆️", "⭐"]} n={6} /></>,
  welcome: (name) => <><span className={styles.banner}><FxPic n="popper" w={44} /><b>환영합니다, {name}님!</b><FxPic n="popper" w={44} /></span><span className={base.confetti}>{seq(18).map((i) => <i key={i} style={css({ "--a": `${(i % 9) * 21 - 84}px`, "--b": `${-80 - (i * 37) % 70}px`, "--c": ["#e5484d", "#f5a524", "#46a758", "#3e8ed0", "#8e4ec6"][i % 5], animationDelay: `${(i % 4) * 0.1}s` })} />)}</span></>,
  award: (name) => <><span className={styles.flash}><FxPic n="burst" w={220} /></span><span className={styles.trophy}><FxPic n="trophy" w={84} /></span><Rain icons={["✨", "🌟", "✨"]} n={8} /><span className={styles.medalText}>오늘의 대상: {name}</span></>,
  hero: (say) => <><span className={styles.shockwave}><FxPic n="shock" w={250} /></span><span className={styles.crash}>{seq(6).map((i) => <i key={i}><FxPic n="dust" w={34} /></i>)}</span><Say text={say} tone="red" /></>,
  ribbon: (say) => <><span className={styles.flash}><FxPic n="pinkburst" w={180} /></span><span className={styles.wrap}><i /><i /><i /></span><span className={styles.tie}><FxPic n="bow" w={54} /></span><Rise icons={["🎀", "✨"]} n={6} /><Say text={say} tone="pink" /></>,
  poem: (say) => <><span className={styles.paper}>{say}</span><Rise icons={["🍂", "✒️", "🍁"]} n={6} /></>,
  trip: (say) => <><span className={styles.plane}><FxPic n="plane" w={64} /></span><span className={styles.ticket}><small>오늘의 여행지</small><b>{say}</b></span></>,
  propeller: (say) => <><Rise icons={["💨", "blade"]} n={6} /><Say text={say} tone="blue" up /></>,
  beat: (say) => <><Rise icons={["🎵", "🎶", "💜"]} n={9} /><Say text={say} tone="violet" /></>,
  puzzle: (say) => <><span className={styles.puzzle}>{seq(4).map((i) => <i key={i}><FxPic n="puzzle" w={86} /></i>)}</span><Say text={say} tone="red" up /></>,
  wormhole: (say) => <><span className={styles.late}><Say text={say} tone="violet" /></span></>,
  lunch: (say) => <><span className={styles.box}><FxPic n="bento" w={98} /></span><Rise icons={["⭐", "🍙", "🌟"]} n={8} /><span className={styles.late}><Say text={say} tone="gold" up /></span></>,
  analyze: (say) => <><span className={styles.scan} /><span className={styles.report}><small>AI 분석 결과</small><b>{say}</b><i /></span></>,
  spin: (say) => <><Orbit icons={["🪐", "✨", "⭐", "✨"]} n={4} lap={4.4} /><Say text={say} tone="blue" up /></>,
  constellation: (name) => <span className={styles.stars}><svg viewBox="0 0 200 92"><path d="M14 66 48 26 86 50 120 16 152 44 186 30M86 50 104 80 152 44" pathLength={1} fill="none" stroke="#bfe3ff" strokeWidth="2.5" />{[[14, 66], [48, 26], [86, 50], [120, 16], [152, 44], [186, 30], [104, 80]].map(([x, y], i) => <path key={i} style={{ animationDelay: `${i * 0.2}s` }} d={`M${x} ${y - 10}l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z`} fill="#fff3b0" stroke="#ffd75a" strokeWidth="1" />)}</svg><b>{name}자리</b></span>,
  inspect: (say) => <><span className={styles.token}><FxPic n="mapae" w={92} /></span><span className={styles.flash}><FxPic n="burst" w={190} /></span><Say text={say} tone="red" up /></>,
  ledger: (say) => <span className={styles.ledger}><small>저승 명부</small><b>{say}</b></span>,
  treasure: (say) => <><span className={styles.flash}><FxPic n="burst" w={200} /></span><Rain icons={["🪙", "💎", "🪙", "👑", "🪙", "💰"]} n={20} /><Say text={say} tone="gold" /></>,
  ink: (say) => <><span className={styles.ink}>{[[-88, 6, 46], [-62, 74, 38], [48, 78, 42], [76, 10, 50], [-8, 128, 34]].map(([x, y, w], i) => <FxPic key={i} n={i % 2 ? "inkpeony" : "inkflower"} w={w} className={styles.bloom} style={{ left: x - w / 2, bottom: y, animationDelay: `${i * 0.22}s` }} />)}</span><Orbit icons={["🦋", "🦋"]} n={2} lap={3.4} /><Say text={say} tone="ink" /></>,
  melody: (say) => <><span className={styles.waves}>{seq(3).map((i) => <i key={i}><FxPic n="ripple" w={200} /></i>)}</span><Rise icons={["🎵", "🎶", "🎼"]} n={8} /><Say text={say} tone="mint" /></>,
};
export const GIFTS: ReadonlySet<SkillKind> = new Set(Object.keys(DRAW) as SkillKind[]);
export default function GiftFx({ kind, say }: { kind: SkillKind; say?: string }) {
  return <span aria-hidden="true">{DRAW[kind]?.(say)}</span>;
}
