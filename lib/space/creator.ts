// 크리에이터 스튜디오 존(GAME-215, 2026-12-17 사용자 「일단 넣어서 다만들어봐」, 기획은 GAME-187).
// 벽 없이 트인 안마당(사용자 「벽이 많은건 별로야」 「바닥색으로 나누면 되니까 벽은 굳이 필요없자나」): 구역은 바닥 매트 색으로만 나눈다.
// 가운데 로비(PD 데스크) · 서쪽 놀이(촬영 세트장 · 분장실 · 녹음 부스) · 동쪽 작업(편집실 · 매니저 데스크 · 인터뷰 부스) · 북쪽 AI 갤러리 · 남동쪽 무대.
// 자리는 아홉 개 모두 잡고, 기능은 로비 · 촬영 세트장 · 편집실 · AI 갤러리만 연다(나머지는 「촬영 준비 중」).
// 빈 바닥 그림(cr-ground) 위에 부품을 놓는다. 배치는 사용자가 고른 시안(generated/characters/creator/layout-mock.jpg, layoutmock.py)과 같은 좌표.
// 테스트 중이라 관리자만 들어온다. 크기는 다른 존과 같은 5400×3600. 서버(chat-server/space.mjs)와 같은 값은 시험으로 맞춘다.
import { buildMap, inBand, type GameMap, type Kind, type Rect, type Spot } from './world.ts';

export const CREATOR_WORLD = { width: 5400, height: 3600 };
/** 꽃 담장 안쪽 */
export const CREATOR_AREA: Rect = { left: 170, right: 5230, top: 320, bottom: 3400 };
/** 들어오면 서는 곳(남서쪽 꽃 아치 안)과 나가는 곳(아치 아래 발판) */
export const CREATOR_START: Spot = { x: 1250, y: 3040 };
export const CREATOR_EXIT: Spot = { x: 1250, y: 3300 };
/** 마을 쪽 문 자리와, 나가면 서는 자리(마을 오른쪽 길). 마을 문 그림은 존을 열 때 놓는다 */
export const CREATOR_DOOR: Spot = { x: 3900, y: 1640 };
export const CREATOR_OUTSIDE: Spot = { x: 3800, y: 1640 };
export const CREATOR_NEAR = 80;
/** 나가는 선: 꽃 아치 폭만. 서버와 같은 값 */
export const CREATOR_EXIT_BAND: Rect = { left: 1090, right: 1410, top: 3230, bottom: 3400 };
export const nearExit = (p: Spot) => inBand(p, CREATOR_EXIT_BAND) || Math.hypot(p.x - CREATOR_EXIT.x, p.y - CREATOR_EXIT.y) < CREATOR_NEAR;

/** 구역(위치 표시 · 미니맵). 바닥 매트 자리와 같다. open이 아니면 「촬영 준비 중」 */
export interface CZone extends Rect { id: string; name: string; icon: string; open: boolean; tint: string }
export const CREATOR_ZONES: CZone[] = [
  { id: 'gallery', name: 'AI 갤러리', icon: '🖼️', open: true, tint: '#efe6f5', left: 1020, right: 4380, top: 320, bottom: 830 },
  { id: 'set', name: '촬영 세트장', icon: '📸', open: true, tint: '#f6e9df', left: 280, right: 1740, top: 980, bottom: 1620 },
  { id: 'lobby', name: '중앙 로비', icon: '🎬', open: true, tint: '#f7f1e3', left: 1950, right: 3450, top: 980, bottom: 2430 },
  { id: 'edit', name: '편집실', icon: '✂️', open: true, tint: '#e3eef5', left: 3690, right: 5140, top: 980, bottom: 1620 },
  { id: 'dress', name: '분장실', icon: '💄', open: false, tint: '#f3e4ea', left: 170, right: 925, top: 1820, bottom: 2340 },
  { id: 'booth', name: '녹음 부스', icon: '🎙️', open: false, tint: '#e6e4f1', left: 1025, right: 1800, top: 1820, bottom: 2340 },
  { id: 'manager', name: '매니저 데스크', icon: '📇', open: false, tint: '#e7efe2', left: 3580, right: 4390, top: 1820, bottom: 2340 },
  { id: 'interview', name: '인터뷰 부스', icon: '🎤', open: false, tint: '#f2ecd9', left: 4480, right: 5225, top: 1820, bottom: 2340 },
  { id: 'gate', name: '스튜디오 입구', icon: '🚪', open: true, tint: '#ece7df', left: 800, right: 1730, top: 2740, bottom: 3400 },
  { id: 'stage', name: '무대', icon: '💃', open: false, tint: '#e2ecd6', left: 3550, right: 4850, top: 2700, bottom: 3320 },
];
export const czoneOf = (p: Spot): CZone | null => CREATOR_ZONES.find((z) => p.x >= z.left && p.x < z.right && p.y >= z.top && p.y < z.bottom) ?? null;

/** E로 여는 자리. 그림이 없는 동안에는 화면이 이 자리에 간판을 세운다 */
export type CreatorStand = 'pd' | 'set' | 'edit' | 'aigallery';
export const CREATOR_STANDS: Record<CreatorStand, Spot & { label: string }> = {
  pd: { x: 2700, y: 1800, label: '🎬 PD 데스크 · 오늘 촬영' },
  set: { x: 1075, y: 1610, label: '📸 촬영 세트장' },
  edit: { x: 4290, y: 1680, label: '✂️ 편집실' },
  aigallery: { x: 2700, y: 780, label: '🖼️ AI 갤러리 · 이번 주 주제전' },
};
export const CREATOR_STAND_NEAR = 170;
export const creatorStandAt = (p: Spot): CreatorStand | null =>
  (Object.keys(CREATOR_STANDS) as CreatorStand[]).find((k) => Math.hypot(p.x - CREATOR_STANDS[k].x, p.y - CREATOR_STANDS[k].y) < CREATOR_STAND_NEAR) ?? null;

/** 시안과 같은 자리(발밑 가운데). layoutmock.py가 만든 layout.json 그대로 */
const PLACED: { kind: Kind; x: number; y: number }[] = [
  { kind: 'cr-flower', x: 1916, y: 661 },
  { kind: 'cr-flower', x: 2348, y: 661 },
  { kind: 'cr-flower', x: 3052, y: 661 },
  { kind: 'cr-flower', x: 3488, y: 661 },
  { kind: 'cr-easel', x: 1294, y: 668 },
  { kind: 'cr-easel', x: 4106, y: 668 },
  { kind: 'cr-gallery', x: 2700, y: 689 },
  { kind: 'cr-bench', x: 1652, y: 717 },
  { kind: 'cr-bench', x: 2700, y: 717 },
  { kind: 'cr-bench', x: 3748, y: 717 },
  { kind: 'cr-plant', x: 3832, y: 1273 },
  { kind: 'cr-editdesk', x: 4085, y: 1308 },
  { kind: 'cr-editdesk', x: 4493, y: 1308 },
  { kind: 'cr-plant', x: 1610, y: 1329 },
  { kind: 'cr-lamp', x: 2278, y: 1329 },
  { kind: 'cr-lamp', x: 3122, y: 1329 },
  { kind: 'cr-cork', x: 4880, y: 1364 },
  { kind: 'cr-screen', x: 2700, y: 1399 },
  { kind: 'cr-backdrop', x: 1118, y: 1406 },
  { kind: 'cr-shelf', x: 492, y: 1413 },
  { kind: 'cr-camera', x: 1072, y: 1547 },
  { kind: 'cr-dchair', x: 1329, y: 1547 },
  { kind: 'cr-plant', x: 3832, y: 1547 },
  { kind: 'cr-editdesk', x: 4085, y: 1589 },
  { kind: 'cr-editdesk', x: 4493, y: 1589 },
  { kind: 'cr-drawer', x: 4929, y: 1589 },
  { kind: 'cr-pddesk', x: 2700, y: 1723 },
  { kind: 'cr-plant', x: 2215, y: 1927 },
  { kind: 'cr-plant', x: 3185, y: 1927 },
  { kind: 'cr-white', x: 4078, y: 2074 },
  { kind: 'cr-foam', x: 1459, y: 2081 },
  { kind: 'cr-softbox', x: 4859, y: 2127 },
  { kind: 'cr-flower', x: 1118, y: 2152 },
  { kind: 'cr-cabinet', x: 3734, y: 2152 },
  { kind: 'cr-armchair', x: 2197, y: 2187 },
  { kind: 'cr-armchair', x: 3206, y: 2187 },
  { kind: 'cr-rack', x: 745, y: 2208 },
  { kind: 'cr-vanity', x: 429, y: 2215 },
  { kind: 'cr-mic', x: 1308, y: 2250 },
  { kind: 'cr-mixer', x: 1589, y: 2250 },
  { kind: 'cr-armchair', x: 4676, y: 2250 },
  { kind: 'cr-armchair', x: 5034, y: 2250 },
  { kind: 'cr-table', x: 2405, y: 2257 },
  { kind: 'cr-table', x: 2995, y: 2257 },
  { kind: 'cr-mdesk', x: 4008, y: 2278 },
  { kind: 'cr-table', x: 4852, y: 2303 },
  { kind: 'cr-arch', x: 1248, y: 3252 },
  { kind: 'cr-stage', x: 4201, y: 3270 },
];
export const CREATOR: GameMap = buildMap(PLACED, CREATOR_AREA);
