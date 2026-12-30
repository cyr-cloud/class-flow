import { useId } from "react";

// 꼴등 얼굴 낙서에 붙이는 스티커(GAME-253, 2026-12-29 사용자 「재미있는 스티커도 몇개」 「똥스티커, 파란색 멍 반투명하게, 혹 이런거 ㅋㅋㅋㅋ」 「자연스럽게 생긴 스티커도, 그림체를 각각 다르게」).
// 그림 하나는 100×100 칸. 순서(번호)는 저장된 낙서가 쓰니 바꾸지 말고 뒤에만 더한다. 개수는 chat-server/draw.mjs의 STICKER_KINDS와 같아야 한다.
const INK = "#3b2a22";
const line = { stroke: INK, strokeWidth: 3.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const star = (x: number, y: number, r: number) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.45 : r; return `${(x + Math.cos(a) * k).toFixed(1)},${(y + Math.sin(a) * k).toFixed(1)}`; }).join(" ");

/** 피부에 스며드는 것: 테두리 없이 가장자리가 투명해진다. 그라데이션 이름은 그림마다 따로(숨은 그림의 이름을 가리키면 안 칠해지는 브라우저가 있다) */
function Bump() {
  const id = useId();
  return <>
    <defs>
      <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0776d" /><stop offset=".45" stopColor="#ef8d80" stopOpacity=".92" /><stop offset=".78" stopColor="#ef9a8b" stopOpacity=".45" /><stop offset="1" stopColor="#ef9a8b" stopOpacity="0" /></linearGradient>
      <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8f3b33" stopOpacity=".95" /><stop offset=".5" stopColor="#8f3b33" stopOpacity=".6" /><stop offset=".85" stopColor="#8f3b33" stopOpacity="0" /></linearGradient>
      <radialGradient id={`${id}c`}><stop offset="0" stopColor="#d8372f" stopOpacity=".75" /><stop offset="1" stopColor="#d8372f" stopOpacity="0" /></radialGradient>
      <radialGradient id={`${id}d`}><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    </defs>
    <path d="M-4 90C12 88 14 71 19 57 25 36 37 25 51 25s26 11 32 32c5 14 7 31 21 33z" fill={`url(#${id}a)`} />
    <path d="M-4 90C12 88 14 71 19 57 25 36 37 25 51 25s26 11 32 32c5 14 7 31 21 33" fill="none" stroke={`url(#${id}b)`} strokeWidth="3" />
    <ellipse cx="52" cy="44" rx="27" ry="19" fill={`url(#${id}c)`} />
    <ellipse cx="39" cy="42" rx="7" ry="10" transform="rotate(34 39 42)" fill={`url(#${id}d)`} />
  </>;
}
/** 혹부리 영감처럼 턱 밑에 매달린 혹(2026-12-29 사용자 「혹부리영감처럼 밑에 혹도 추가」). 위쪽이 턱에 스며든다 */
function ChinBump() {
  const id = useId(), P = "M22 0C26 20 8 34 8 60c0 24 18 38 42 38s42-14 42-38C92 34 74 20 78 0";
  return <>
    <defs>
      <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#efa48d" stopOpacity="0" /><stop offset=".3" stopColor="#efa08a" stopOpacity=".85" /><stop offset=".6" stopColor="#ee937f" /><stop offset="1" stopColor="#dd7767" /></linearGradient>
      <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stopColor="#8f3b33" stopOpacity="0" /><stop offset=".45" stopColor="#8f3b33" stopOpacity=".7" /><stop offset="1" stopColor="#8f3b33" stopOpacity=".95" /></linearGradient>
      <radialGradient id={`${id}c`}><stop offset="0" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    </defs>
    <path d={`${P}z`} fill={`url(#${id}a)`} />
    <path d={P} fill="none" stroke={`url(#${id}b)`} strokeWidth="3" />
    <ellipse cx="32" cy="58" rx="9" ry="14" transform="rotate(18 32 58)" fill={`url(#${id}c)`} />
    <path d="M62 80q8-3 11-10M52 86q4 0 7-1" fill="none" stroke="#b4544a" strokeOpacity=".55" strokeWidth="2.5" strokeLinecap="round" />
  </>;
}
function Bruise() {
  const id = useId();
  return <>
    <defs>
      <radialGradient id={`${id}a`}><stop offset="0" stopColor="#4b3a9c" stopOpacity=".72" /><stop offset=".45" stopColor="#3f5fc0" stopOpacity=".58" /><stop offset=".75" stopColor="#4f86cf" stopOpacity=".3" /><stop offset="1" stopColor="#6fa08c" stopOpacity="0" /></radialGradient>
      <radialGradient id={`${id}b`}><stop offset="0" stopColor="#3a2a80" stopOpacity=".6" /><stop offset="1" stopColor="#3a2a80" stopOpacity="0" /></radialGradient>
    </defs>
    <ellipse cx="50" cy="50" rx="49" ry="43" fill={`url(#${id}a)`} transform="rotate(-14 50 50)" />
    <ellipse cx="40" cy="44" rx="19" ry="14" fill={`url(#${id}b)`} transform="rotate(20 40 44)" /><ellipse cx="62" cy="58" rx="15" ry="11" fill={`url(#${id}b)`} />
  </>;
}
function DarkCircle() {
  const id = useId();
  return <>
    <defs><radialGradient id={`${id}a`} cy=".42"><stop offset="0" stopColor="#3b2b4e" stopOpacity=".72" /><stop offset=".5" stopColor="#4d3a63" stopOpacity=".46" /><stop offset="1" stopColor="#6b5580" stopOpacity="0" /></radialGradient></defs>
    <ellipse cx="50" cy="48" rx="50" ry="25" fill={`url(#${id}a)`} />
    <path d="M20 54q30 17 60 0" fill="none" stroke="#3b2b4e" strokeOpacity=".35" strokeWidth="2.5" strokeLinecap="round" />
  </>;
}
function Flush() {
  const id = useId();
  return <>
    <defs><radialGradient id={`${id}a`}><stop offset="0" stopColor="#f2425f" stopOpacity=".72" /><stop offset=".5" stopColor="#f56478" stopOpacity=".42" /><stop offset="1" stopColor="#f78a94" stopOpacity="0" /></radialGradient></defs>
    <ellipse cx="50" cy="50" rx="49" ry="36" fill={`url(#${id}a)`} />
  </>;
}
/** 진짜처럼 · 픽셀 · 크레용처럼 그림체가 다른 것(public/space/doodle) */
const photo = (file: string) => <image href={`/space/doodle/${file}.webp`} width="100" height="100" />;

export const DOODLE_STICKERS: { name: string; art: React.ReactNode }[] = [
  { name: "웃는 똥", art: <>
    <path d="M52 8c9 6 13 13 8 21 12 1 18 9 13 18 12 2 17 11 12 20 9 4 11 22-8 24H23C5 90 6 72 16 67c-5-9 1-18 12-20-4-10 3-17 13-18 9-1 14-9 11-21z" fill="#9a6238" {...line} />
    <path d="M33 47c12 4 26 3 37-1M22 68c18 5 40 5 59-1" fill="none" stroke="#6f4224" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M30 74q-6 3-5 9" fill="none" stroke="#c99567" strokeWidth="4" strokeLinecap="round" />
    <circle cx="39" cy="58" r="6" fill="#fff" {...line} strokeWidth={2.5} /><circle cx="61" cy="58" r="6" fill="#fff" {...line} strokeWidth={2.5} />
    <circle cx="40" cy="59" r="2.6" fill={INK} /><circle cx="60" cy="59" r="2.6" fill={INK} />
    <path d="M41 75q9 9 18 0z" fill="#fff" {...line} strokeWidth={2.5} />
  </> },
  { name: "진짜 같은 똥", art: photo("poop") },
  { name: "멍", art: <Bruise /> },
  { name: "혹", art: <Bump /> },
  { name: "빙글빙글 별", art: <>
    <ellipse cx="50" cy="54" rx="41" ry="17" fill="none" stroke="#e8b33a" strokeWidth="3" strokeDasharray="7 7" strokeLinecap="round" />
    <polygon points={star(17, 47, 15)} fill="#ffd84d" {...line} strokeWidth={3} /><polygon points={star(83, 47, 15)} fill="#ffd84d" {...line} strokeWidth={3} /><polygon points={star(50, 70, 18)} fill="#ffd84d" {...line} strokeWidth={3} />
  </> },
  { name: "반창고", art: photo("bandage") },
  { name: "콧물", art: <>
    <path d="M38 8h20c5 20-1 34 3 50 3 15-3 30-13 30S32 74 36 58c3-16-3-30 2-50z" fill="#a9dd7c" fillOpacity=".88" {...line} />
    <path d="M43 20c1 14-2 24 0 38" fill="none" stroke="#e4f8cf" strokeWidth="5" strokeLinecap="round" />
  </> },
  { name: "눈물", art: <>
    <path d="M50 8c16 26 27 40 27 56a27 27 0 0 1-54 0c0-16 11-30 27-56z" fill="#6fc3f5" fillOpacity=".88" {...line} />
    <path d="M36 62c0 9 5 15 12 16" fill="none" stroke="#e3f5ff" strokeWidth="6" strokeLinecap="round" />
  </> },
  { name: "다크서클", art: <DarkCircle /> },
  { name: "빨개진 볼", art: <Flush /> },
  { name: "콧수염", art: photo("stache") },
  { name: "광대 코", art: photo("nose") },
  { name: "키스 자국", art: photo("kiss") },
  { name: "파리", art: photo("fly") },
  { name: "픽셀 선글라스", art: photo("shades") },
  { name: "크레용 왕관", art: photo("crown") },
  { name: "먹물", art: photo("ink") },
  { name: "화남", art: <path d="M40 10c2 18-6 28-28 28M60 10c-2 18 6 28 28 28M40 90c2-18-6-28-28-28M60 90c-2-18 6-28 28-28" fill="none" stroke="#e5322d" strokeWidth="10" strokeLinecap="round" /> },
  { name: "턱 혹", art: <ChinBump /> },
  // 2026-12-30 사용자 「얼굴에 붙일수있는 스티커도 종류 더 늘려줘」
  { name: "인형 눈", art: photo("googly") },
  { name: "돼지 코", art: photo("pig") },
  { name: "앞니 빠진 입", art: photo("grin") },
  { name: "메롱", art: photo("tongue") },
  { name: "일자 눈썹", art: photo("brow") },
  { name: "고양이 수염", art: photo("whisker") },
  { name: "나무 코", art: photo("longnose") },
  { name: "밥풀과 김", art: photo("rice") },
  { name: "산타 수염", art: photo("beard") },
  { name: "유니콘 뿔", art: photo("horn") },
  { name: "계란프라이", art: photo("egg") },
  { name: "세 번째 눈", art: photo("thirdeye") },
  { name: "번진 립스틱", art: photo("smear") },
  { name: "순정만화 눈", art: photo("sparkle") },
  { name: "콧김", art: photo("steam") },
  { name: "픽셀 불꽃", art: photo("flame") },
  { name: "뱅글뱅글 볼", art: photo("spiral") },
  { name: "꼬마 문어", art: photo("octopus") },
  { name: "꼴등 쪽지", art: <>
    <path d="M12 14 86 8l6 66-18 18-56 3z" fill="#ffe66b" {...line} /><path d="m92 74-20 1 2 17z" fill="#e8c93f" {...line} />
    <text x="50" y="62" transform="rotate(-5 50 55)" textAnchor="middle" fontSize="34" fontWeight="900" fill="#d9332b">꼴등</text>
  </> },
  { name: "쿨쿨", art: <g fill="#5b8def" {...line} strokeWidth={3}><path d="M8 60h30v7L22 86h17v9H7v-7l16-19H8z" /><path d="M42 34h24v6L54 55h13v8H41v-6l13-15H42z" /><path d="M70 10h20v5L80 28h11v7H69v-5l10-13h-9z" /></g> },
];
/** 붙인 뒤 바꿀 수 있는 크기. chat-server/draw.mjs와 같다 */
export const STICKER_MIN = 60, STICKER_MAX = 800;
/** 붙이는 크기(그림판 1000 칸 가운데). 굵기 버튼 네 개를 그대로 쓴다 */
export const STICKER_SIZES = [130, 210, 310, 440];

export function StickerIcon({ index }: { index: number }) {
  return <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">{DOODLE_STICKERS[index].art}</svg>;
}
