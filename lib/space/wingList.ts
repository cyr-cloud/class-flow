// 날개 다섯 종(GAME-175). 화면·API·DB(202612140201_wings.sql)가 같은 이름을 쓴다.
// 2026-12-14 학생 공개: 루루의 날개 상점에서 발자국 500으로 사고, 단 날개는 모든 존에서 보인다.
export const WINGS = [
  { id: "sun-feather", name: "햇살 깃털 날개" },
  { id: "firefly", name: "반딧불 날개" },
  { id: "petal", name: "꽃잎 날개" },
  { id: "crescent", name: "초승달 날개" },
  { id: "maple", name: "단풍 날개" },
] as const;

export type Wing = (typeof WINGS)[number];
export type WingId = Wing["id"];
export const WING_PRICE = 500;
export const isWing = (v: unknown): v is WingId => typeof v === "string" && WINGS.some((w) => w.id === v);
export const wingImage = (id: WingId, flying = false) => `/test-wings/${id}-${flying ? "open" : "folded"}.webp`;
