// 크리에이터 스튜디오 존(GAME-215, 2026-12-17 사용자 「일단 넣어서 다만들어봐」, 기획은 GAME-187).
// 벽 없이 트인 안마당(사용자 「벽이 많은건 별로야」 「바닥색으로 나누면 되니까 벽은 굳이 필요없자나」): 구역은 바닥 매트 색으로만 나눈다.
// 가운데 로비(PD 데스크) · 서쪽 놀이(촬영 세트장 · 분장실 · 녹음 부스) · 동쪽 작업(편집실 · 매니저 데스크 · 인터뷰 부스) · 북쪽 AI 갤러리 · 남동쪽 무대.
// 자리는 아홉 개 모두 잡고, 기능은 로비 · 촬영 세트장 · 편집실 · AI 갤러리 · 녹음 부스 · 인터뷰 부스 · 매니저 데스크 · 무대를 연다(나머지는 「촬영 준비 중」).
// 빈 바닥 그림(cr-ground) 위에 부품을 놓는다. 배치는 사용자가 고른 시안(generated/characters/creator/layout-mock.jpg, layoutmock.py)과 같은 좌표.
// 2026-12-22부터 공개: 판타지 모험대 기본(33~40)을 다 모았거나 크리에이터 캐릭터(49~64)가 있는 사람 · 관리자(DB creator_open_for_me). 크기는 다른 존과 같은 5400×3600. 서버(chat-server/space.mjs)와 같은 값은 시험으로 맞춘다.
import { buildMap, inBand, type GameMap, type Kind, type Rect, type Spot } from './world.ts';

export const CREATOR_WORLD = { width: 5400, height: 3600 };
/** 꽃 담장 안쪽 */
export const CREATOR_AREA: Rect = { left: 170, right: 5230, top: 320, bottom: 3400 };
/** 들어오면 서는 곳(왼쪽 담장 ON AIR 아치 안쪽)과 나가는 곳(아치 사이 통로).
 *  2026-12-22 사용자 「마을에선 오른쪽으로 나갔는데 크리에이터 스튜디오에선 밑에서 올라오니까 이상해 … 왼쪽에서 등장하게 해」 → 질문지 「왼쪽 담장에 옆모습 아치」 */
export const CREATOR_START: Spot = { x: 330, y: 1660 };
export const CREATOR_EXIT: Spot = { x: 200, y: 1650 };
/** 마을 쪽 문 자리(마을 오른쪽 끝 돌 아치, GAME-241)와 나가면 서는 자리(아치 앞 길). world.ts DOORS.creator와 같다 */
export const CREATOR_DOOR: Spot = { x: 5240, y: 1890 };
export const CREATOR_OUTSIDE: Spot = { x: 5060, y: 1890 };
export const CREATOR_NEAR = 80;
/** 나가는 선: 아치 두 기둥 사이 통로만. 서버와 같은 값 */
export const CREATOR_EXIT_BAND: Rect = { left: 170, right: 260, top: 1570, bottom: 1730 };
export const nearExit = (p: Spot) => inBand(p, CREATOR_EXIT_BAND) || Math.hypot(p.x - CREATOR_EXIT.x, p.y - CREATOR_EXIT.y) < CREATOR_NEAR;

/** 구역(위치 표시 · 미니맵). 바닥 매트 자리와 같다. open이 아니면 「촬영 준비 중」 */
export interface CZone extends Rect { id: string; name: string; icon: string; open: boolean; tint: string }
export const CREATOR_ZONES: CZone[] = [
  { id: 'gallery', name: 'AI 갤러리', icon: '🖼️', open: true, tint: '#efe6f5', left: 1020, right: 4380, top: 320, bottom: 830 },
  { id: 'set', name: '촬영 세트장', icon: '📸', open: true, tint: '#f6e9df', left: 280, right: 1740, top: 980, bottom: 1620 },
  { id: 'lobby', name: '중앙 로비', icon: '🎬', open: true, tint: '#f7f1e3', left: 1950, right: 3450, top: 980, bottom: 2430 },
  { id: 'edit', name: '편집실', icon: '✂️', open: true, tint: '#e3eef5', left: 3690, right: 5140, top: 980, bottom: 1620 },
  { id: 'dress', name: '분장실', icon: '💄', open: true, tint: '#f3e4ea', left: 170, right: 925, top: 1820, bottom: 2340 },
  { id: 'booth', name: '녹음 부스', icon: '🎙️', open: true, tint: '#e6e4f1', left: 1025, right: 1800, top: 1820, bottom: 2340 },
  { id: 'manager', name: '매니저 데스크', icon: '📇', open: true, tint: '#e7efe2', left: 3580, right: 4390, top: 1820, bottom: 2340 },
  { id: 'interview', name: '인터뷰 부스', icon: '🎤', open: true, tint: '#f2ecd9', left: 4480, right: 5225, top: 1820, bottom: 2340 },
  { id: 'gate', name: '스튜디오 입구', icon: '🚪', open: true, tint: '#ece7df', left: 800, right: 1730, top: 2740, bottom: 3400 },
  { id: 'stage', name: '무대', icon: '💃', open: true, tint: '#e2ecd6', left: 3550, right: 4850, top: 2700, bottom: 3320 },
];
export const czoneOf = (p: Spot): CZone | null => CREATOR_ZONES.find((z) => p.x >= z.left && p.x < z.right && p.y >= z.top && p.y < z.bottom) ?? null;

/** E로 여는 자리. 그림이 없는 동안에는 화면이 이 자리에 간판을 세운다 */
export type CreatorStand = 'pd' | 'set' | 'edit' | 'aigallery' | 'channel' | 'booth' | 'interview' | 'manager' | 'dress';
export const CREATOR_STANDS: Record<CreatorStand, Spot & { label: string }> = {
  pd: { x: 2700, y: 1800, label: '🎬 PD 데스크: 오늘 촬영' },
  set: { x: 1075, y: 1610, label: '📸 촬영 세트장' },
  edit: { x: 4290, y: 1680, label: '✂️ 편집실' },
  aigallery: { x: 2700, y: 780, label: '🖼️ AI 갤러리: 이달의 주제전' },
  // 로비 전광판 앞(GAME-236 내 채널)
  channel: { x: 2700, y: 1480, label: '📺 내 채널: 구독자 전광판' },
  // 녹음 부스(GAME-239, 2026-12-20): 1초 듣고 맞히기
  booth: { x: 1412, y: 2080, label: '🎙️ 녹음 부스: 1초 듣고 맞히기' },
  // 인터뷰 부스(GAME-240, 2026-12-20): 내가 면접관, 이어지는 꼬리 질문 고르기
  interview: { x: 4852, y: 2080, label: '🎤 인터뷰 부스: 내가 면접관' },
  // 매니저 데스크(GAME-242, 2026-12-21): 공고에 맞는 경험 카드 고르기
  manager: { x: 4008, y: 2080, label: '📇 매니저 데스크: 공고 맞춤 카드' },
  // 분장실(GAME-244, 2026-12-22): 얼굴 꾸미기 스티커 · 모자 · 동물 귀를 발자국으로 사기
  dress: { x: 548, y: 2080, label: '💄 분장실: 얼굴 꾸미기' },
};
/** 누르면 그 자리 창이 열리는 물건(GAME-344: 이름표만 눌리고 그림은 안 눌리던 것을 맞췄다) */
export const STAND_PROPS: Record<string, CreatorStand> = { 'cr-pddesk': 'pd', 'cr-camera': 'set', 'cr-backdrop': 'set', 'cr-editdesk': 'edit', 'cr-mic': 'booth', 'cr-mixer': 'booth', 'cr-softbox': 'interview', 'cr-white': 'manager', 'cr-cabinet': 'manager', 'cr-vanity': 'dress' };
export const CREATOR_STAND_NEAR = 170;
/** 방 하나가 통째로 그 자리인 곳: 방 매트 위 어디서든 열린다(2026-12-19 사용자 「편집실 버튼 뜨는 범위가 너무 작아」).
 *  간판이 매트 바로 아래에 서 있어서 아래로 조금 더 넓힌다 */
const STAND_ROOMS: Partial<Record<CreatorStand, string>> = { edit: 'edit', set: 'set', aigallery: 'gallery', booth: 'booth', interview: 'interview', manager: 'manager', dress: 'dress' };
const ROOM_PAD = 200;
export const creatorStandAt = (p: Spot): CreatorStand | null => {
  const near = (Object.keys(CREATOR_STANDS) as CreatorStand[]).find((k) => Math.hypot(p.x - CREATOR_STANDS[k].x, p.y - CREATOR_STANDS[k].y) < CREATOR_STAND_NEAR);
  if (near) return near;
  return (Object.keys(STAND_ROOMS) as CreatorStand[]).find((k) => {
    const z = CREATOR_ZONES.find((r) => r.id === STAND_ROOMS[k]);
    return !!z && p.x >= z.left && p.x < z.right && p.y >= z.top && p.y < z.bottom + (k === 'aigallery' ? 0 : ROOM_PAD);
  }) ?? null;
};

/** 뛰어다니는 스태프와 PD(2026-12-18 사용자 「바쁘게 뛰어다니는 스텝들이 있으면 더 좋을거같긴해」 「PD도 만들어야하지않나?」).
 *  학생 캐릭터와 헷갈리지 않게 얼굴을 점 눈으로 그린 배경 인물이다(「이목구비를 다르게 하면 될거같은데」). 말을 걸 수 없고 길을 막지 않는다.
 *  자리는 시계로만 정해서(서버 없이) 모두가 같은 모습을 본다. 길은 구역 사이 빈 바닥만 지난다 */
export interface StaffLeg extends Spot { /** 이 점까지 가는 걸음 */ act: 'run' | 'walk' }
export interface Staff { id: 'ad' | 'fm' | 'snd'; name: string; /** 출발을 서로 어긋나게(초) */ offset: number; route: StaffLeg[] }
export const STAFF_SPEED = { run: 300, walk: 130 };
export const CREATOR_STAFF: Staff[] = [
  { id: 'ad', name: '조연출', offset: 0, route: [{ x: 1850, y: 900, act: 'walk' }, { x: 3520, y: 900, act: 'run' }, { x: 3520, y: 2550, act: 'run' }, { x: 1850, y: 2550, act: 'run' }] },
  { id: 'fm', name: '플로어 매니저', offset: 7, route: [{ x: 975, y: 1720, act: 'walk' }, { x: 1790, y: 1720, act: 'run' }, { x: 1790, y: 2560, act: 'run' }, { x: 975, y: 2560, act: 'run' }] },
  { id: 'snd', name: '음향', offset: 13, route: [{ x: 3600, y: 1720, act: 'run' }, { x: 4435, y: 1720, act: 'run' }, { x: 4435, y: 2600, act: 'run' }, { x: 3600, y: 2600, act: 'walk' }] },
];
/** PD는 데스크 왼쪽 앞에 서 있다 */
export const CREATOR_PD: Spot & { name: string } = { x: 2500, y: 1790, name: 'PD' };
/** 맞으면 주저앉는 표정(GAME-248, 2026-12-22 사용자 「스태프들 때렸을때 주저앉으면서 울거나 놀라거나 눈이 x자로 되게」 → 질문지 「주저앉기 + 표정 3가지 번갈아」). 칠 때마다 차례로 돈다 */
export const STAFF_HIT_FACES = ['cry', 'wow', 'x'] as const;
function STAFF_HIT_FILES() { return (['ad', 'fm', 'snd'] as const).flatMap((id) => STAFF_HIT_FACES.map((f) => `cr-staff-${id}-hit-${f}`)); }
/** 스태프 그림 파일 이름(space/ 아래). 옆모습은 오른쪽을 본다 */
export const STAFF_FILES = [...(['ad', 'fm', 'snd'] as const).flatMap((id) => (['run', 'walk'] as const).flatMap((a) => (['side', 'front', 'back'] as const).map((d) => `cr-staff-${id}-${a}-${d}`))), 'cr-pd', ...STAFF_HIT_FILES()];
/** 그 시각(초)에 스태프가 있는 자리와 보일 그림 */
export function staffAt(s: Staff, sec: number): Spot & { img: string; flip: boolean } {
  const n = s.route.length, legs = s.route.map((to, i) => { const from = s.route[(i + n - 1) % n]; return { from, to, time: Math.hypot(to.x - from.x, to.y - from.y) / STAFF_SPEED[to.act] }; });
  const total = legs.reduce((a, l) => a + l.time, 0);
  let t = (((sec + s.offset) % total) + total) % total, leg = legs[0];
  for (const l of legs) { leg = l; if (t < l.time) break; t -= l.time; }
  const k = Math.min(1, t / leg.time), dx = leg.to.x - leg.from.x, dy = leg.to.y - leg.from.y;
  const dir = Math.abs(dx) >= Math.abs(dy) ? 'side' : dy > 0 ? 'front' : 'back';
  return { x: leg.from.x + dx * k, y: leg.from.y + dy * k, img: `cr-staff-${s.id}-${leg.to.act}-${dir}`, flip: dir === 'side' && dx < 0 };
}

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
  { kind: 'cr-shelf2', x: 492, y: 1413 },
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
  { kind: 'cr-archl', x: 125, y: 1830 },
  { kind: 'cr-stage2', x: 4201, y: 3270 },
];
/** 무대(GAME-243, 2026-12-21 사용자 질문지 「조명만 켜지기」): 무대 바닥 위에서 7번 춤을 추는 사람 수만큼 조명이 켜진다(셋 이상이면 넷 다 + 꽃가루).
 *  누가 춤추는지는 마을 서버가 이미 모두에게 보내서 화면만 센다(서버 · DB 없음, 보상 없음).
 *  무대 그림(cr-stage2, 844×806, 발밑 4201·3270) 위에 올라설 수 있게: 그림 전체를 막지 않고 앞 치마 둘만 막아 가운데 계단으로 오른다.
 *  무대 그림은 바닥 뒤끝(STAGE_DEPTH)에 그려서, 바닥 위에 선 사람이 그림에 가려지지 않는다 */
export const STAGE_FLOOR: Rect = { left: 3800, right: 4600, top: 2900, bottom: 3075 };
/** PD 책상 뒤 ON AIR 의자 자리(world.ts SEATS 'cr-pddesk' = 책상 밑동 2700,1723에서 130 위). 서버 chat-server/space.mjs ONAIR_SEAT와 같은 값 */
export const ONAIR_SEAT = { x: 2700, y: 1593 };
export const onAirSeat = (p: { x: number; y: number }) => Math.hypot(p.x - ONAIR_SEAT.x, p.y - ONAIR_SEAT.y) < 20;
export const STAGE_DEPTH = 2900;
const STAGE_SKIRTS: Rect[] = [{ left: 3790, right: 3990, top: 3075, bottom: 3240 }, { left: 4412, right: 4612, top: 3075, bottom: 3240 }];
/** 켜질 조명 수(0~4)와 꽃가루 */
export const stageLights = (dancers: number) => ({ lit: dancers >= 3 ? 4 : dancers, party: dancers >= 3 });
export const CREATOR: GameMap = buildMap(PLACED, CREATOR_AREA, { blocks: STAGE_SKIRTS });
