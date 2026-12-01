// 지금 하는 강의 목록의 규칙 (GAME-42). 저장소와 떼어 놓아 시험할 수 있게 한다.

/** 강사 화면에서 이만큼 소식이 없으면 닫은 것으로 본다(다른 탭에 가려지면 1분에 한 번쯤 묻는다) */
export const LIVE_MS = 150_000;
export const MAX_OPEN = 60;

export interface LiveLesson { code: string; title: string; current: number; total: number }
export type Open = Record<string, number>;

export function parseOpen(raw: string | null): Open {
  try {
    const v: unknown = raw ? JSON.parse(raw) : null;
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v).filter((e): e is [string, number] => /^[a-zA-Z0-9_-]{1,64}$/.test(e[0]) && typeof e[1] === "number"));
  } catch { return {}; }
}

/** 방금 본 강의를 적고, 이미 닫힌 것은 지운다 */
export function markSeen(open: Open, code: string, now: number): Open {
  return Object.fromEntries(
    Object.entries({ ...open, [code]: now }).filter(([, at]) => now - at < LIVE_MS).sort((a, b) => b[1] - a[1]).slice(0, MAX_OPEN),
  );
}

interface Lesson { session: { title?: string | null; pdfName: string | null; pdfKey: string | null; currentSlide: number; totalSlides: number; unlisted?: boolean } }

/** 자료가 올라와 있고, 숨기지 않았고, 강사 화면이 열려 있는 것만. 제목 순 */
export function liveLessons(read: { code: string; seen: number; state: Lesson | null }[], now: number): LiveLesson[] {
  return read.flatMap(({ code, seen, state }) => {
    const s = state?.session;
    if (!s?.pdfKey || s.unlisted || !(now - seen < LIVE_MS)) return [];
    return [{ code, title: s.title || s.pdfName || "강의", current: s.currentSlide, total: s.totalSlides }];
  }).sort((a, b) => a.title.localeCompare(b.title, "ko"));
}
