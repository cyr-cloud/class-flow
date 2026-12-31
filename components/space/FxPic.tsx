"use client";

// 스킬 소품 그림(GAME-342, 2026-12-31 사용자 「코덱스로 이미지 생성해서 스킬들좀 퀄리티 있게」): 이모지 대신 public/space/fx의 그림을 쓴다
import type { CSSProperties } from "react";
import styles from "./FxPic.module.css";

export type FxName = "mapae" | "book" | "coin" | "gem" | "ingot" | "pouch" | "inkflower" | "inkpeony" | "inkfly" | "ghostcandle" | "trophy" | "bulb" | "spirit" | "leaf" | "bento" | "onigiri" | "dove" | "holo" | "shield" | "flake" | "panel" | "clap" | "lantern" | "glint"
  | "plane" | "ticket" | "scroll" | "quill" | "maple" | "note" | "notes" | "puzzle" | "planet" | "star" | "bow" | "heart" | "portal" | "banner" | "dust" | "burst" | "stamp" | "thumb" | "comet" | "popper" | "blossom" | "petal" | "redball" | "uparrow" | "rose" | "crystal" | "clapper" | "story" | "lens" | "rocket" | "bag" | "dizzy" | "key" | "crown" | "blade" | "balloon" | "sparkle" | "circle" | "ray" | "ripple" | "pinkburst" | "wisp" | "bolt" | "orb" | "shock" | "whirl";
/** 스킬 목록(lib/space/skills.ts)의 떠오르는 이모지를 그림으로 */
const OF: Record<string, FxName> = { "✨": "sparkle", "⭐": "star", "🌟": "star", "★": "star", "✦": "sparkle", "💡": "bulb", "🍃": "leaf", "🕊️": "dove", "☀️": "burst", "⚗️": "ingot", "🌸": "blossom", "🌺": "blossom", "💮": "petal", "⬆️": "uparrow", "🕹️": "star", "👏": "clap", "🥁": "clap", "🏆": "trophy", "🎀": "bow", "🍂": "maple", "🍁": "maple", "✒️": "quill", "✏️": "quill", "🖌️": "quill", "🎨": "quill",
  "✈️": "plane", "🧳": "ticket", "💨": "dust", "🎵": "note", "🎶": "notes", "🎼": "notes", "💜": "heart", "💗": "heart", "💛": "coin", "🧩": "puzzle", "🌀": "portal", "🍱": "bento", "🍙": "onigiri", "🪐": "planet", "🪙": "coin", "💎": "gem", "👑": "crown", "💰": "pouch", "🦋": "inkfly", "👍": "thumb", "🌹": "rose", "❄": "flake", "💫": "dizzy", "🔮": "crystal", "🎬": "clapper", "📖": "story", "👣": "lens", "🔎": "lens",
  "🏮": "lantern", "🎊": "popper", "🎉": "popper", "🚀": "rocket", "🔒": "key", "🎈": "redball", "🔧": "blade", "🐴": "mapae", "🕯️": "ghostcandle", "⚡": "bolt", "🤫": "star", "🛍️": "bag", "💌": "heart", "💃": "notes", "🤡": "redball", "🔍": "lens", "✂️": "popper", "🌙": "lantern", "🌠": "comet" };
/** w: 가로(px). 그림이 없는 이모지는 글자 그대로 */
export default function FxPic({ n, w = 30, className, style }: { n: string; w?: number; className?: string; style?: CSSProperties }) {
  const name = OF[n] ?? n;
  if (!/^[a-z]+$/.test(name)) return <>{n}</>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`${styles.pic} ${className ?? ""}`} src={`/space/fx/${name}.webp`} alt="" draggable={false} style={{ width: w, ...style }} />;
}
/** 말풍선 앞의 작은 그림. 그림이 없으면 아무것도 붙이지 않는다 */
export function FxIcon({ n }: { n: string }) { return /^[a-z]+$/.test(OF[n] ?? n) ? <FxPic n={n} className={styles.icon} w={20} /> : null; }
