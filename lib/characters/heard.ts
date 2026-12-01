// 소개 영상을 처음 열었는지 이 브라우저에 기억한다 (GAME-43). 처음 한 번만 소리가 저절로 나온다.

const KEY = "classflow:character-heard";

export function parseHeard(raw: string | null): number[] {
  try {
    const v: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(v) ? v.filter((n): n is number => Number.isInteger(n)) : [];
  } catch { return []; }
}

export function hasHeard(id: number): boolean {
  try { return parseHeard(localStorage.getItem(KEY)).includes(id); } catch { return true; }
}

export function markHeard(id: number): void {
  try { localStorage.setItem(KEY, JSON.stringify([...new Set([...parseHeard(localStorage.getItem(KEY)), id])])); } catch { /* 기억하지 못해도 된다 */ }
}
