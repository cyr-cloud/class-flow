// 크리에이터 스튜디오 존(GAME-215, 2026-12-17 사용자 「일단 넣어서 다만들어봐」, 기획은 GAME-187).
// 가운데 로비(PD 데스크) · 서쪽 놀이(촬영 세트장 · 분장실 · 녹음 부스) · 동쪽 작업(편집실 · 매니저 데스크 · 인터뷰 부스) · 북쪽 AI 갤러리 · 남쪽 야외 무대.
// 자리는 아홉 개 모두 잡고, 기능은 로비 · 촬영 세트장 · 편집실 · AI 갤러리만 연다(나머지는 「촬영 준비 중」).
// 지도 그림은 시안을 고른 뒤 넣는다. 그 전에는 화면이 방마다 색 바닥을 그린다. 테스트 중이라 관리자만 들어온다.
// 크기는 다른 존과 같은 5400×3600. 서버(chat-server/space.mjs)와 같은 값은 시험으로 맞춘다.
import { buildMap, inBand, type GameMap, type Rect, type Spot } from './world.ts';

export const CREATOR_WORLD = { width: 5400, height: 3600 };
export const CREATOR_AREA: Rect = { left: 300, right: 5100, top: 420, bottom: 3500 };
/** 들어오면 서는 곳(남서쪽 문 안)과 나가는 곳(남서쪽 문) */
export const CREATOR_START: Spot = { x: 1500, y: 3280 };
export const CREATOR_EXIT: Spot = { x: 1500, y: 3470 };
/** 마을 쪽 문 자리와, 나가면 서는 자리(마을 오른쪽 길). 마을 문 그림은 존을 열 때 놓는다 */
export const CREATOR_DOOR: Spot = { x: 3900, y: 1640 };
export const CREATOR_OUTSIDE: Spot = { x: 3800, y: 1640 };
export const CREATOR_NEAR = 80;
/** 나가는 선: 남서쪽 문 폭만. 서버와 같은 값 */
export const CREATOR_EXIT_BAND: Rect = { left: 1320, right: 1680, top: 3440, bottom: 3600 };
export const nearExit = (p: Spot) => inBand(p, CREATOR_EXIT_BAND) || Math.hypot(p.x - CREATOR_EXIT.x, p.y - CREATOR_EXIT.y) < CREATOR_NEAR;

/** 방(위치 표시 · 미니맵 · 임시 바닥). open이 아니면 「촬영 준비 중」 */
export interface CZone extends Rect { id: string; name: string; icon: string; open: boolean; tint: string }
export const CREATOR_ZONES: CZone[] = [
  { id: 'gallery', name: 'AI 갤러리', icon: '🖼️', open: true, tint: '#efe6f5', left: 300, right: 5100, top: 420, bottom: 1100 },
  { id: 'set', name: '촬영 세트장', icon: '📸', open: true, tint: '#f6e9df', left: 300, right: 1900, top: 1100, bottom: 2300 },
  { id: 'lobby', name: '중앙 로비', icon: '🎬', open: true, tint: '#f7f1e3', left: 1900, right: 3500, top: 1100, bottom: 3000 },
  { id: 'edit', name: '편집실', icon: '✂️', open: true, tint: '#e3eef5', left: 3500, right: 5100, top: 1100, bottom: 2300 },
  { id: 'dress', name: '분장실', icon: '💄', open: false, tint: '#f3e4ea', left: 300, right: 1100, top: 2300, bottom: 3000 },
  { id: 'booth', name: '녹음 부스', icon: '🎙️', open: false, tint: '#e6e4f1', left: 1100, right: 1900, top: 2300, bottom: 3000 },
  { id: 'manager', name: '매니저 데스크', icon: '📇', open: false, tint: '#e7efe2', left: 3500, right: 4300, top: 2300, bottom: 3000 },
  { id: 'interview', name: '인터뷰 부스', icon: '🎤', open: false, tint: '#f2ecd9', left: 4300, right: 5100, top: 2300, bottom: 3000 },
  { id: 'gate', name: '스튜디오 입구', icon: '🚪', open: true, tint: '#ece7df', left: 300, right: 2700, top: 3000, bottom: 3500 },
  { id: 'stage', name: '야외 무대', icon: '💃', open: false, tint: '#e2ecd6', left: 2700, right: 5100, top: 3000, bottom: 3500 },
];
export const czoneOf = (p: Spot): CZone | null => CREATOR_ZONES.find((z) => p.x >= z.left && p.x < z.right && p.y >= z.top && p.y < z.bottom) ?? null;

/** E로 여는 자리. 그림이 없는 동안에는 화면이 이 자리에 간판을 세운다 */
export type CreatorStand = 'pd' | 'set' | 'edit' | 'aigallery';
export const CREATOR_STANDS: Record<CreatorStand, Spot & { label: string }> = {
  pd: { x: 2700, y: 1700, label: '🎬 PD 데스크 · 오늘 촬영' },
  set: { x: 1100, y: 1600, label: '📸 촬영 세트장' },
  edit: { x: 4300, y: 1600, label: '✂️ 편집실' },
  aigallery: { x: 2700, y: 700, label: '🖼️ AI 갤러리 · 이번 주 주제전' },
};
export const CREATOR_STAND_NEAR = 170;
export const creatorStandAt = (p: Spot): CreatorStand | null =>
  (Object.keys(CREATOR_STANDS) as CreatorStand[]).find((k) => Math.hypot(p.x - CREATOR_STANDS[k].x, p.y - CREATOR_STANDS[k].y) < CREATOR_STAND_NEAR) ?? null;

/** 부품은 지도 시안을 고른 뒤 놓는다. 지금은 빈 바닥 */
export const CREATOR: GameMap = buildMap([], CREATOR_AREA);
