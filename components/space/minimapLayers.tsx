// 존마다 미니맵 바탕(2026-12-03 사용자 「미니맵도 오피스랑 중세존 없다」).
// 틀(MiniMap)은 그대로 두고 존마다 여기 한 칸씩만 더한다 — 크기(world)와 바탕 그림(Layer) 둘이면 된다.
// 새 존(예: 중세 왕국)은 MINIMAPS에 { world, label, Layer }를 넣으면 작은 지도·큰 지도 모두 그 존 지도로 바뀐다.

import { CREATOR_EXIT, CREATOR_WORLD, CREATOR_ZONES } from "@/lib/space/creator";
import { COSMOS_EXIT, COSMOS_WORLD, COSMOS_ZONES } from "@/lib/space/cosmos";
import { GOLMOK_EXIT, GOLMOK_WORLD, GOLMOK_ZONES } from "@/lib/space/golmok";
import type { ReactNode } from "react";
import { CHRISTMAS, DOORS, GROUND, MAILBOX, PLACES, VILLAGE_ART, WORLD } from "@/lib/space/world";
import { NPCS } from "@/lib/space/npcs";
import { BOARD } from "@/lib/space/screen";
import { OFFICE_AREA, OFFICE_BOSS_SEAT, OFFICE_EXIT, OFFICE_GATE, OFFICE_WORLD, OFFICE_ZONES } from "@/lib/space/office";
import { MEDIEVAL_EXIT, MEDIEVAL_THRONE, MEDIEVAL_WORLD, MEDIEVAL_ZONES } from "@/lib/space/medieval";
import { FANTASY_EXIT, FANTASY_WORLD, FANTASY_ZONES, QUEST_BOARD } from "@/lib/space/fantasy";
import { HOUSES, type HouseInfo } from "@/lib/space/houses";
import styles from "./MiniMap.module.css";

export interface MapCtx {
  /** 전광판에 노래가 나오는 중(마을 무대 음파) */
  playing: boolean;
  /** 마을 그림 파일 주소(이름 → URL) */
  art: Record<string, string>;
  /** 오피스 팀 이름(팀 id → 이름) */
  teams: Record<string, string>;
  /** 입주한 분양 집(GAME-211). 내 집은 강조, 5등급은 왕관 */
  houses?: HouseInfo[];
}
export interface MiniMapSpec {
  world: { width: number; height: number };
  /** 화면 읽기 프로그램에 읽히는 지도 이름 */
  label: string;
  Layer: (c: MapCtx) => ReactNode;
}

const SHORT: Record<string, string> = { "강의 도서관": "도서관", "집중 자습관": "자습관", "라이브 강의실": "라이브", "발표 무대": "무대", "연못 정원": "연못", "중앙 광장": "광장" };

/** 마을에서 다른 존으로 들어가는 입구. 중세 왕국은 마을 맨 아래 가운데, 두 연못 사이(중세 존 세션이 정한 자리) */
export const VILLAGE_GATES: { id: string; name: string; icon: string; x: number; y: number; side?: boolean }[] = [
  { id: "office", name: "오피스", icon: "🏢", x: DOORS.office.x, y: DOORS.office.y },
  { id: "medieval", name: "중세 왕국", icon: "🏰", x: DOORS.medieval.x, y: DOORS.medieval.y - 40, side: true },
  // 크리에이터 스튜디오(GAME-241): 마을 오른쪽 끝 아치. 오른쪽 끝이라 이름은 위에
  { id: "creator", name: "스튜디오", icon: "🎬", x: DOORS.creator.x - 170, y: DOORS.creator.y },
];

/** 입구 표시: 둥근 판 + 그림 글자 + 이름 */
/** side: 이름을 위가 아니라 오른쪽에(맨 아래 입구처럼 위 글자와 겹칠 때) */
function Gate({ x, y, icon, name, size, side }: { x: number; y: number; icon: string; name: string; size: number; side?: boolean }) {
  return (
    <g className={styles.gate} transform={`translate(${x} ${y})`}>
      <circle r={size} />
      <text className={styles.icon} y={size * 0.36} style={{ fontSize: size * 1.1 }}>{icon}</text>
      {side ? <text x={size * 1.25} y={size * 0.4} style={{ textAnchor: "start" }}>{name}</text> : <text y={-size * 1.25}>{name}</text>}
    </g>
  );
}

function VillageLayer({ playing }: MapCtx) {
  return (
    <>
      <rect width={WORLD.width} height={WORLD.height} fill={VILLAGE_ART["ground-grass"] ? "#93d660" : "#a9b956"} />
      {GROUND.map((r, i) => <rect key={i} x={r.left} y={r.top} width={r.right - r.left} height={r.bottom - r.top} rx="40" fill={r.kind === "deck" ? "#d9a46c" : "#fbe7c8"} />)}
      {[2160, 3240].map((x) => <ellipse key={x} cx={x} cy="3266" rx="240" ry="145" fill="#8fc6d8" />)}
      {CHRISTMAS ? <path d="M2700 1440 L2890 1851 L2510 1851 Z" fill="#5f8a4a" /> : <circle cx="2700" cy="1710" r="165" fill="#8fc6d8" />}
      <rect x={MAILBOX.x - 50} y={MAILBOX.y - 90} width="100" height="100" rx="24" fill="#e2542f" stroke="#fff" strokeWidth="16" />
      {NPCS.map((n) => <circle key={n.id} cx={n.x} cy={n.y - 20} r="46" fill="#8a5a3c" stroke="#fff" strokeWidth="16" />)}
      {PLACES.filter((p) => p.name !== "오피스").map((p) => <text key={p.name} x={(p.left + p.right) / 2} y={p.name === "중앙 광장" ? 2211 : p.name === "연못 정원" ? 3111 : (p.top + p.bottom) / 2 + 40}>{SHORT[p.name] ?? p.name}</text>)}
      {playing && (
        <g className={styles.wave} transform={`translate(${BOARD.x} ${BOARD.y + 60})`} aria-label="무대에서 노래가 나오고 있어요">
          {[-150, -75, 0, 75, 150].map((x, i) => <rect key={x} x={x - 26} y={-150} width="52" height="300" rx="26" style={{ animationDelay: `${-i * 0.23}s` }} />)}
        </g>
      )}
      {/* 아직 지도가 없는 존(중세 왕국 등)은 흐리게 「준비 중」 — 열리지 않은 곳을 찾아 헤매지 않게 */}
      {VILLAGE_GATES.map((g) => { const ready = g.id in MINIMAPS; return <g key={g.id} opacity={ready ? 1 : 0.5}><Gate x={g.x} y={g.y} icon={g.icon} name={ready ? g.name : `${g.name}, 준비 중`} size={110} side={g.side} /></g>; })}
    </>
  );
}

function OfficeLayer({ art, teams }: MapCtx) {
  const a = OFFICE_AREA;
  return (
    <>
      <rect width={OFFICE_WORLD.width} height={OFFICE_WORLD.height} fill="#e9e1d6" />
      {art.officeroom && <image href={art.officeroom} width={OFFICE_WORLD.width} height={OFFICE_WORLD.height} preserveAspectRatio="none" opacity="0.55" />}
      <rect x={a.left} y={a.top} width={a.right - a.left} height={a.bottom - a.top} rx="40" fill="none" stroke="#b9a48f" strokeWidth="24" />
      {OFFICE_ZONES.map((z) => (
        <rect key={z.id} className={styles.zone} data-kind={z.id.startsWith("team") ? "team" : z.id} x={z.left + 24} y={z.top + 24} width={z.right - z.left - 48} height={z.bottom - z.top - 48} rx="50" />
      ))}
      {OFFICE_ZONES.map((z) => (
        <text key={`t${z.id}`} x={(z.left + z.right) / 2} y={(z.top + z.bottom) / 2 + 50}>{teams[z.id] ? `${z.name}, ${teams[z.id]}` : z.name}</text>
      ))}
      <Gate x={OFFICE_BOSS_SEAT.x} y={OFFICE_BOSS_SEAT.y - 40} icon="📢" name="대표 자리" size={90} />
      <Gate x={OFFICE_GATE.x} y={OFFICE_GATE.y} icon="🚪" name="게이트" size={90} />
      <text x={OFFICE_EXIT.x + 420} y={OFFICE_EXIT.y + 30} className={styles.small}>마을로 ↙</text>
    </>
  );
}

/** 중세 왕국(GAME-81): 바닥 그림을 흐리게 깔고 구역 이름 · 왕좌 · 마을로 나가는 성문 */
/** 분양 집(GAME-211): 빈 집은 흐린 집, 남의 집은 집, 내 집은 「내 집」 글자와 함께. 5등급은 왕관 */
function HouseMarks({ zone, houses = [] }: { zone: string; houses?: HouseInfo[] }) {
  return (
    <>
      {HOUSES.filter((h) => h.zone === zone).map((h) => {
        const info = houses.find((x) => x.id === h.id);
        return (
          <g key={h.id} opacity={info ? 1 : 0.5}>
            <Gate x={h.x} y={h.y - 110} icon={info?.grade === 5 ? "👑" : "🏠"} name={info?.mine ? "내 집" : ""} size={info?.mine ? 95 : 70} />
          </g>
        );
      })}
    </>
  );
}
function MedievalLayer({ art, houses }: MapCtx) {
  return (
    <>
      <rect width={MEDIEVAL_WORLD.width} height={MEDIEVAL_WORLD.height} fill="#a9b956" />
      {art.mground && <image href={art.mground} width={MEDIEVAL_WORLD.width} height={MEDIEVAL_WORLD.height} preserveAspectRatio="none" opacity="0.6" />}
      {MEDIEVAL_ZONES.map((z) => (
        <text key={z.id} x={(z.left + z.right) / 2} y={z.id === "throne" ? 3250 : (z.top + z.bottom) / 2 + 50}>{z.name}</text>
      ))}
      <Gate x={MEDIEVAL_THRONE.x} y={MEDIEVAL_THRONE.y - 60} icon="👑" name="왕좌" size={90} />
      <HouseMarks zone="medieval" houses={houses} />
      <text x={MEDIEVAL_EXIT.x + 460} y={MEDIEVAL_EXIT.y + 30} className={styles.small}>마을로 ↑</text>
    </>
  );
}

/** 판타지 모험대(2026-12-06, 테스트 중): 바닥 그림 · 구역 이름 · 의뢰판 · 중세 왕국으로 나가는 아치 */
function FantasyLayer({ art, houses }: MapCtx) {
  return (
    <>
      <rect width={FANTASY_WORLD.width} height={FANTASY_WORLD.height} fill="#8fb36a" />
      {art.fground && <image href={art.fground} width={FANTASY_WORLD.width} height={FANTASY_WORLD.height} preserveAspectRatio="none" opacity="0.6" />}
      {FANTASY_ZONES.map((z) => <text key={z.id} x={(z.left + z.right) / 2} y={(z.top + z.bottom) / 2 + 50}>{z.name}</text>)}
      <Gate x={QUEST_BOARD.x} y={QUEST_BOARD.y - 80} icon="📜" name="의뢰판" size={90} />
      <HouseMarks zone="fantasy" houses={houses} />
      <text x={FANTASY_EXIT.x - 380} y={FANTASY_EXIT.y - 120} className={styles.small}>중세 왕국 →</text>
    </>
  );
}

/** 크리에이터 스튜디오(GAME-215, 테스트 중): 방 바닥 · 이름 · 마을로 나가는 문 */
function CreatorLayer({ art }: MapCtx) {
  return (
    <>
      <rect width={CREATOR_WORLD.width} height={CREATOR_WORLD.height} fill="#3b3531" />
      {art.cground ? <image href={art.cground} width={CREATOR_WORLD.width} height={CREATOR_WORLD.height} preserveAspectRatio="none" opacity="0.6" />
        : CREATOR_ZONES.map((z) => <rect key={z.id} x={z.left} y={z.top} width={z.right - z.left} height={z.bottom - z.top} rx="28" fill={z.tint} opacity={z.open ? 1 : 0.6} />)}
      {CREATOR_ZONES.map((z) => <text key={z.id} x={(z.left + z.right) / 2} y={(z.top + z.bottom) / 2 + 50}>{z.name}</text>)}
      <text x={CREATOR_EXIT.x + 160} y={CREATOR_EXIT.y + 30} className={styles.small}>← 마을로</text>
    </>
  );
}

/** 골목 마을(GAME-269, 테스트 중): 바닥 그림 · 구역 이름 · 스튜디오로 나가는 아치 */
function CosmosLayer({ art }: MapCtx) {
  return (
    <>
      <rect width={COSMOS_WORLD.width} height={COSMOS_WORLD.height} fill="#1d2148" />
      {art.csground && <image href={art.csground} width={COSMOS_WORLD.width} height={COSMOS_WORLD.height} preserveAspectRatio="none" opacity="0.8" />}
      {COSMOS_ZONES.filter((z) => z.id !== "gate").map((z) => <text key={z.id} x={(z.left + z.right) / 2} y={(z.top + z.bottom) / 2 + 50}>{z.name}</text>)}
      <text x={COSMOS_EXIT.x + 120} y={COSMOS_EXIT.y + 30} className={styles.small}>← 골목 마을</text>
    </>
  );
}
function GolmokLayer({ art }: MapCtx) {
  return (
    <>
      <rect width={GOLMOK_WORLD.width} height={GOLMOK_WORLD.height} fill="#7fa35c" />
      {art.gmground && <image href={art.gmground} width={GOLMOK_WORLD.width} height={GOLMOK_WORLD.height} preserveAspectRatio="none" opacity="0.7" />}
      {GOLMOK_ZONES.filter((z) => z.id !== "upper" && z.id !== "lower").map((z) => <text key={z.id} x={(z.left + z.right) / 2} y={(z.top + z.bottom) / 2 + 50}>{z.name}</text>)}
      <text x={2700} y={1250}>윗골목</text>
      <text x={1100} y={2550}>아랫골목</text>
      <text x={GOLMOK_EXIT.x + 420} y={GOLMOK_EXIT.y + 30} className={styles.small}>← 스튜디오</text>
    </>
  );
}

export const MINIMAPS: Record<string, MiniMapSpec> = {
  village: { world: WORLD, label: "마을", Layer: VillageLayer },
  office: { world: OFFICE_WORLD, label: "오피스", Layer: OfficeLayer },
  medieval: { world: MEDIEVAL_WORLD, label: "중세 왕국", Layer: MedievalLayer },
  fantasy: { world: FANTASY_WORLD, label: "판타지 모험대", Layer: FantasyLayer },
  creator: { world: CREATOR_WORLD, label: "크리에이터 스튜디오", Layer: CreatorLayer },
  golmok: { world: GOLMOK_WORLD, label: "골목 마을", Layer: GolmokLayer },
  cosmos: { world: COSMOS_WORLD, label: "우주 연구소", Layer: CosmosLayer },
};
