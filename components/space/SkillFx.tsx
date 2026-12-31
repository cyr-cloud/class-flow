"use client";

// 전설 스킬 효과(GAME-326). 발밑 층(under)은 사람 칸에, 머리 위 층(over)은 이름표 칸에 그린다. 눈에 씌우는 것은 PersonDeco가 맡는다
import FxPic, { FxIcon } from "./FxPic";
import GiftFx, { GIFTS } from "./GiftFx";
import { SIGNS, SKILLS, type SkillKind } from "@/lib/space/skills";
import styles from "./SkillFx.module.css";

/** from: 스킬을 쓴 사람인지, 곁에서 걸린 사람인지 */
export interface Fx { id: number; pid: string; kind: SkillKind; from: boolean; left?: boolean; /** 걸린 사람이 하는 말 */ say?: string; /** 가까운 순서(파도타기) */ order?: number }
const ICON = Object.fromEntries(Object.values(SKILLS).map((s) => [s.kind, s.icon])) as Record<SkillKind, string>;
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);

/** 한 사람에게만 거는 희귀 스킬의 종류 */
const ONE = new Set(Object.values(SKILLS).filter((s) => s.one).map((s) => s.kind));

export function SkillUnder({ fx }: { fx: Fx }) {
  if (ONE.has(fx.kind) && !fx.from) return <><span className={styles.ring} aria-hidden="true"><FxPic n="circle" w={176} /></span>{(fx.kind === "beat" || fx.kind === "wormhole") && <span className={fx.kind === "beat" ? styles.pads : styles.vortex} aria-hidden="true">{fx.kind === "beat" ? <><i /><i /><i /><i /></> : <FxPic n="portal" w={190} />}</span>}</>;
  if (fx.kind === "royal" && fx.from) return <span className={styles.carpet} aria-hidden="true" />;
  if (fx.kind === "spotlight" && fx.from) return <span className={styles.pool} aria-hidden="true" />;
  return null;
}

/** posed: 칼을 쥔 동작 그림이 있어서 칼을 따로 그리지 않는다 */
export function SkillOver({ fx, posed = false }: { fx: Fx; posed?: boolean }) {
  const { kind, from } = fx;
  if ((kind === "starlight" || kind === "quake") && from) return null; // 땅과 화면은 WideFx.tsx
  if (kind === "starlight") return <span aria-hidden="true"><span className={styles.pillar}><FxPic n="ray" w={150} /></span><span className={styles.bulb}><FxPic n="bulb" w={62} /></span>{fx.say && <span className={styles.bought} data-kind={kind}>{fx.say}</span>}</span>;
  if (kind === "aurora" && from) return <span className={styles.aurora} aria-hidden="true"><i /><i /><i /></span>;
  // 드라코의 친구 용(2026-12-30 사용자 「용의 불꽃은 용이 등장해서 불뿜는게 좋지않나?」): 네 장면을 이은 그림
  if (kind === "fire" && from) return <span className={styles.dragonBox} data-left={fx.left || undefined} aria-hidden="true"><span className={styles.dragon} /></span>;
  if (SIGNS[kind] && from) return <span aria-hidden="true"><span className={styles.sign} data-tone="star" data-brief={ONE.has(kind) || undefined}>{SIGNS[kind][0]}</span><span className={styles.petals}>{seq(6).map((i) => <i key={i} style={{ "--a": `${i * 30 - 75}px`, animationDelay: `${i * 0.3}s` } as React.CSSProperties}><FxPic n={SIGNS[kind]![1]} /></i>)}</span></span>;
  // 그을린 사람: 잠깐 불이 붙었다가 꺼지고 연기가 오른다. 검댕과 탄 머리는 PersonDeco가 그린다(2026-12-30 사용자 「그을린 효과가 아니라 그냥 까매진느낌」)
  if (kind === "fire") return <span aria-hidden="true"><span className={styles.burning}><i /><i /><i /></span><span className={styles.smoke}><i /><i /></span>{fx.say && <span className={styles.bought} data-kind={kind} style={{ animationDelay: `${(fx.order ?? 0) * -0.13}s` }}><FxIcon n={ICON[kind]} />{fx.say}</span>}</span>;
  // 희귀 스킬(GAME-333, GAME-334): 걸린 한 사람에게만 보이는 것
  if (GIFTS.has(kind)) return <GiftFx kind={kind} say={fx.say} />;
  if (kind === "shield") return <span aria-hidden="true"><span className={styles.shield}><FxPic n="shield" w={74} /></span><span className={styles.bought} data-kind={kind}>{fx.say}</span></span>;
  if (kind === "praise") return <span className={styles.praise} aria-hidden="true"><FxPic n="stamp" w={112} /><b>참<br />잘했어요</b></span>;
  if (kind === "like") return <span aria-hidden="true"><span className={styles.petals}>{seq(10).map((i) => <i key={i} style={{ "--a": `${(i * 37) % 130 - 65}px`, animationDelay: `${i * 0.2}s` } as React.CSSProperties}><FxPic n={i % 2 ? "👍" : "💗"} /></i>)}</span><span className={styles.bought} data-kind={kind}>{fx.say}</span></span>;
  if (kind === "reboot") return <span className={styles.reboot} aria-hidden="true"><span>재시작 중…</span><span>재시작 완료!</span></span>;
  if (kind === "wish") return <span aria-hidden="true"><span className={styles.comet}><FxPic n="comet" w={120} /></span><span className={styles.petals}>{seq(8).map((i) => <i key={i} style={{ "--a": `${i * 20 - 70}px`, animationDelay: `${0.5 + i * 0.25}s` } as React.CSSProperties}><FxPic n="✨" /></i>)}</span><span className={styles.bought} data-kind={kind}>{fx.say}</span></span>;
  if (kind === "portrait") return <span aria-hidden="true"><span className={styles.frame} /><span className={styles.plate}>{fx.say}</span></span>;
  if (!from && (kind === "halo" || fx.say)) return <span aria-hidden="true">{kind === "halo" && <svg className={styles.halo} viewBox="0 0 80 28"><ellipse cx="40" cy="14" rx="33" ry="9" fill="none" stroke="#8a5a00" strokeWidth="9" /><ellipse cx="40" cy="14" rx="33" ry="9" fill="none" stroke="#ffd84d" strokeWidth="5.5" /></svg>}
    {fx.say && <span className={styles.bought} data-kind={kind} style={{ animationDelay: `${(fx.order ?? 0) * -0.13}s` }}><FxIcon n={ICON[kind]} />{fx.say}</span>}</span>;
  if (!from && (kind === "film" || kind === "sepia" || kind === "aurora")) return null;
  if (kind === "solve") return !from ? null : <span className={styles.stamp} aria-hidden="true">해결!</span>;
  if (kind === "stars") return from ? <span className={styles.sign} data-tone="star" aria-hidden="true">오늘의 별점</span>
    : <span className={styles.stars} aria-hidden="true">{seq(5).map((i) => <i key={i} style={{ animationDelay: `${i * 0.16}s` }}><FxPic n="star" w={28} /></i>)}</span>;
  if (kind === "soldout" && !from) return <span className={styles.bought} aria-hidden="true"><FxIcon n="bag" />샀어요!</span>;
  if (kind === "soldout") return <span aria-hidden="true"><span className={styles.sign}>완판!</span><span className={styles.confetti}>{seq(16).map((i) => <i key={i} style={{ "--a": `${(i % 8) * 22 - 77}px`, "--b": `${-70 - (i * 37) % 70}px`, "--c": ["#e5484d", "#f5a524", "#46a758", "#3e8ed0", "#8e4ec6"][i % 5], animationDelay: `${(i % 4) * 0.09}s` } as React.CSSProperties} />)}</span></span>;
  // eslint-disable-next-line @next/next/no-img-element
  if (kind === "royal") return from ? null : <img className={styles.crown} src="/space/deco/hat-crown.webp" alt="" aria-hidden="true" draggable={false} />;
  if (!from && (kind === "roses" || kind === "spotlight")) return null;
  if (kind === "blade" && !from) return <span className={styles.dizzy} aria-hidden="true"><i><FxPic n="dizzy" w={40} /></i></span>;
  if (kind === "roses") return <span className={styles.petals} aria-hidden="true">{seq(6).map((i) => <i key={i} style={{ "--a": `${i * 26 - 65}px`, animationDelay: `${i * 0.35}s` } as React.CSSProperties}><FxPic n="rose" w={34} /></i>)}</span>;
  if (kind === "spotlight") return <span className={styles.beam} aria-hidden="true">{seq(8).map((i) => <i key={i} style={{ left: `${18 + (i * 29) % 66}%`, top: `${22 + (i * 41) % 66}%`, animationDelay: `${i * 0.24}s` }}><FxPic n="burst" w={26} /></i>)}</span>;
  if (kind === "blade") return (
    <span className={styles.blade} data-left={fx.left || undefined} aria-hidden="true">
      <svg className={styles.arc} viewBox="0 0 200 200"><path d="M40 28A92 92 0 0 1 176 150A112 112 0 0 0 40 28Z" fill="#eaf6ff" /><path d="M62 36A88 88 0 0 1 172 132A98 98 0 0 0 62 36Z" fill="#fff" /></svg>
      {!posed && <svg className={styles.sword} viewBox="0 0 24 120"><path d="M12 2L17 14V84H7V14Z" fill="#dfe9f2" stroke="#3b2a1d" strokeWidth="2.5" strokeLinejoin="round" /><path d="M12 10V82" stroke="#fff" strokeWidth="2" /><rect x="1.5" y="84" width="21" height="6" rx="3" fill="#c9a24a" stroke="#3b2a1d" strokeWidth="2.5" /><rect x="8" y="90" width="8" height="26" rx="4" fill="#8f2230" stroke="#3b2a1d" strokeWidth="2.5" /></svg>}
      {seq(9).map((i) => <i key={i} style={{ "--a": `${20 + (i * 31) % 90}px`, "--b": `${-60 + (i * 23) % 100}px`, animationDelay: `${0.3 + i * 0.05}s` } as React.CSSProperties}><FxPic n="flake" w={26} /></i>)}
    </span>
  );
  return <span className={styles.hearts} aria-hidden="true">{seq(from ? 6 : 3).map((i) => <i key={i} style={{ "--a": `${((i * 47) % 100) - 50}px`, animationDelay: `${i * 0.4}s` } as React.CSSProperties}><FxPic n="heart" w={28} /></i>)}</span>;
}

/** 루네의 장미 길: 지나간 자리에 남는 장미 */
export function RoseTrail({ list }: { list: readonly { id: number; x: number; y: number }[] }) {
  return <>{list.map((r) => <span key={r.id} className={styles.rose} style={{ left: r.x, top: r.y, zIndex: r.y - 6 }} aria-hidden="true"><FxPic n="rose" w={38} /></span>)}</>;
}

/** 절하는 옆모습. 허리께를 여섯 마디로 나눠 조금씩 돌려 긴 머리와 망토가 끊기지 않고 휜다(2026-12-30 사용자 「허리숙일때 몸이 잘리는데」).
 * 마디는 아래부터 차례로 다음 마디를 품고, 아래로 5%씩 겹친다 */
const BEND = [86, 82, 78, 74, 70, 66], BEND_OVER = 5;
export function Bend({ src }: { src: string }) {
  const part = (top: number, bottom: number) => <i style={{ backgroundImage: `url("${src}")`, clipPath: `inset(${top}% -20% ${100 - bottom}% -20%)` }} />;
  const joint = (k: number): React.ReactNode => <span style={{ transformOrigin: `46% ${BEND[k]}%` }}>{part(BEND[k + 1] ?? 0, Math.min(100, BEND[k] + BEND_OVER))}{k + 1 < BEND.length && joint(k + 1)}</span>;
  return <>{part(BEND[0], 100)}{joint(0)}</>;
}
