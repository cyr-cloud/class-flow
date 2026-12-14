import type { Footprints } from "./level";

// 상단 바(HeaderFootprints)가 읽은 내 발자국·레벨을 마을 화면도 같이 쓴다(GAME-182, 2026-12-14 사용자 「자기 발자국이랑 경험치도 상단에 보이게」
// 「사이트에서 위에 보이는것처럼」). 마을은 전체 화면이라 상단 바가 가려져 있다. 레벨 보상(claim)은 한 번만 받아야 해서 따로 읽지 않고 나눠 쓴다.
let value: Footprints | null = null;
const listeners = new Set<() => void>();

export const footprintsShared = {
  set(next: Footprints) { value = next; listeners.forEach((l) => l()); },
  get: () => value,
  server: () => null,
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
};
