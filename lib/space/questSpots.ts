// 의뢰판 「이동하기」(GAME-109, 2026-12-07 사용자 「해당 의뢰 옆에 이동하기를 누르면 해당 위치로 이동」).
// DB 의뢰의 go 열쇠 → 장소·좌표. 마을 서버(chat-server/space.mjs QUEST_SPOTS)와 같은 값이어야 한다(tests/space.test.mjs가 맞춰 본다).
// board는 마을 밖(내 강의실 — 실습 결과물은 과정·차시별로 거기서 본다, CLS-68)이라 새 창으로 연다.

export type QuestPlace = 'village' | 'office' | 'medieval' | 'fantasy';
export interface QuestSpot { place: QuestPlace; x: number; y: number; label: string }

export const QUEST_SPOTS: Record<string, QuestSpot> = {
  vquiz: { place: 'village', x: 2270, y: 1710, label: '마을 퀴즈 강아지 우드' },
  photo: { place: 'village', x: 1220, y: 600, label: '마을 사진관' },
  focus: { place: 'village', x: 3560, y: 680, label: '마을 자습관' },
  train: { place: 'medieval', x: 4200, y: 760, label: '중세 훈련장' },
  // GAME-124 존마다 퀴즈 의뢰 — 그 존 퀴즈 NPC 앞
  oquiz: { place: 'office', x: 2875, y: 1380, label: '오피스 백 사장님' },
  mquiz: { place: 'medieval', x: 2380, y: 1530, label: '중세 별님 대마법사' },
  forest: { place: 'fantasy', x: 3330, y: 1840, label: '판타지 부엉 길드장' },
};
export const QUEST_BOARD_LINK = '/me#my-room';
