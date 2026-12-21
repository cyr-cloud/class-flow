// 모델하우스(GAME-225, 2026-12-18 사용자 「비어있는 집에 모델하우스 처럼 구경할수있게 예쁘게 가구 배치해서 꾸며놓으면 좋을거같아」「그리고 누구나 들어갈수있도록」).
// 질문지 답: 빈 집 전부 · 1등급 방 · 분양되면 가구는 치우기 · 있는 110개로.
// 빈 집은 누구나 들어가 구경한다(DB house_entry가 빈 집에도 들어가기 표를 준다). 가구는 DB에 없고 이 배치를 화면이 그린다.
// 집 종류마다 한 벌이고, 사면 받는 크기(1등급, 가구 10개)를 그대로 보여 준다. 사람이 들어와 살면 새 주인의 빈 방이 된다.
import { HOUSES } from './houses.ts';
import type { RoomDecor } from './roomDecor.ts';

type Piece = [item: string, x: number, y: number];
// 2026-12-19 사용자 「모델 하우스도 저런 세트 구성으로 넣어두면 이쁠듯」: 집마다 세트 하나로 꾸미고, 그 세트와 짝인 바닥 · 벽지(7~14)를 깐다.
// 놓는 자리는 모든 집이 같다(1등급 바닥 750~1650 × 1040~1640). 세트 40개 가운데 19개를 놓는다:
// 2026-12-20 사용자 「세트 늘린 뒤 더 채우기」→ 1등급 한도(10개)를 넘는 전시용 배치로 허락받음(침실 · 벽난로 · 거실 · 식탁)
const LAYOUT: [part: string, x: number, y: number][] = [
  ['clock', 860, 975], ['window', 1060, 1000], ['wall', 1300, 990], ['frame', 1530, 990], ['bed', 845, 1250],
  ['nightstand', 965, 1160], ['tlamp', 965, 1110], ['shelf', 1110, 1150], ['fireplace', 1300, 1150], ['sofa', 1430, 1320],
  ['rug', 1430, 1480], ['table', 1430, 1420], ['armchair', 1590, 1420], ['lamp', 1600, 1250], ['dtable', 880, 1480],
  ['dchair', 790, 1500], ['stool', 970, 1500], ['vase', 880, 1405], ['plant', 1600, 1600],
];
const SET_ORDER = ['sw', 'sp', 'sc', 'sf', 'sm', 'ss', 'sk', 'sj', 'sr'];
/** 집마다 세트: 중세 오두막은 성 · 하얀 나무 · 카페, 풍차는 바닷가, 판타지 집은 숲 · 별빛 · 핑크 */
const HOUSE_SET: Record<string, string> = { m1: 'sc', m2: 'sw', m3: 'sm', m4: 'sk', f1: 'sf', f2: 'ss', f3: 'sp' };
export const MODEL_ROOMS: Record<string, { set: string; floor: number; wall: number; pieces: Piece[] }> = Object.fromEntries(HOUSES.map((h) => {
  const set = HOUSE_SET[h.id] ?? 'sw', n = 7 + SET_ORDER.indexOf(set);
  return [h.id, { set, floor: n, wall: n, pieces: LAYOUT.map(([part, x, y]): Piece => [`${set}-${part}`, x, y]) }];
}));

/** 빈 집의 모델하우스 꾸밈. 가구 번호는 음수(DB 가구와 겹치지 않게), 주인이 없으니 꾸미기 · 출입 버튼이 나오지 않는다 */
export function modelDecor(houseId: string): RoomDecor | null {
  const h = HOUSES.find((x) => x.id === houseId);
  const m = h && MODEL_ROOMS[h.id];
  if (!h || !m) return null;
  return { house: h.id, mine: false, model: true, grade: 1, floor: m.floor, wall: m.wall, items: m.pieces.map(([item, x, y], i) => ({ id: -1 - i, item, x, y, pet: null, petId: null })) };
}
