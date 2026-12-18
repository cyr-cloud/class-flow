// 모델하우스(GAME-225, 2026-12-18 사용자 「비어있는 집에 모델하우스 처럼 구경할수있게 예쁘게 가구 배치해서 꾸며놓으면 좋을거같아」「그리고 누구나 들어갈수있도록」).
// 질문지 답: 빈 집 전부 · 1등급 방 · 분양되면 가구는 치우기 · 있는 110개로.
// 빈 집은 누구나 들어가 구경한다(DB house_entry가 빈 집에도 들어가기 표를 준다). 가구는 DB에 없고 이 배치를 화면이 그린다.
// 집 종류마다 한 벌이고, 사면 받는 크기(1등급, 가구 10개)를 그대로 보여 준다. 사람이 들어와 살면 새 주인의 빈 방이 된다.
import type { HouseStyle } from './houses.ts';
import { HOUSES } from './houses.ts';
import type { RoomDecor } from './roomDecor.ts';

type Piece = [item: string, x: number, y: number];
/** 집 종류별 바닥 · 벽지(ROOM_FLOORS · ROOM_WALLS 번호)와 가구. 자리는 방 좌표(1등급 바닥 750~1650 × 1040~1640) */
export const MODEL_ROOMS: Record<HouseStyle, { floor: number; wall: number; pieces: Piece[] }> = {
  // 중세 오두막: 헤링본 마루 · 나무 징두리 벽, 벽난로 옆 갑옷과 술통
  m: {
    floor: 3, wall: 4, pieces: [
      ['window-curtain', 1200, 1000], ['fireplace', 1500, 1030], ['bed-single', 845, 1240], ['chest', 845, 1330],
      ['rug-check', 1200, 1430], ['table-round', 1200, 1360], ['dining-chair', 1105, 1385], ['candle', 1200, 1300],
      ['m-armor', 1600, 1180], ['m-barrel', 1590, 1420],
    ],
  },
  // 풍차 집: 크림 마루 · 살구 꽃무늬 벽, 넓은 침대와 소파 앞 찻상
  w: {
    floor: 1, wall: 5, pieces: [
      ['window', 1050, 1000], ['clock', 1350, 990], ['bed-double', 870, 1235], ['bookshelf-s', 1080, 1150],
      ['sofa-2', 1450, 1200], ['pot-monstera', 1610, 1170], ['rug-round', 1450, 1440], ['table-round', 1450, 1380],
      ['tea-set', 1450, 1300], ['floor-lamp', 1620, 1460],
    ],
  },
  // 판타지 집: 세이지 카펫 · 연보라 벽, 커튼 침대와 마법책 · 수정 · 솥
  f: {
    floor: 4, wall: 6, pieces: [
      ['hanging-plant', 1050, 960], ['frame-large', 1350, 990], ['bed-canopy', 860, 1260], ['bookshelf-ladder', 1400, 1170],
      ['f-crystal', 1600, 1180], ['rug-star', 1200, 1460], ['table-round', 1250, 1350], ['f-spellbook', 1250, 1290],
      ['f-mushroom-seat', 1130, 1370], ['f-cauldron', 1580, 1440],
    ],
  },
};

/** 빈 집의 모델하우스 꾸밈. 가구 번호는 음수(DB 가구와 겹치지 않게), 주인이 없으니 꾸미기 · 출입 버튼이 나오지 않는다 */
export function modelDecor(houseId: string): RoomDecor | null {
  const h = HOUSES.find((x) => x.id === houseId);
  if (!h) return null;
  const m = MODEL_ROOMS[h.style];
  return { house: h.id, mine: false, model: true, grade: 1, floor: m.floor, wall: m.wall, items: m.pieces.map(([item, x, y], i) => ({ id: -1 - i, item, x, y, pet: null, petId: null })) };
}
