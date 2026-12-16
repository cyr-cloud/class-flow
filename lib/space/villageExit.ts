// 마을 「나가기」가 갈 곳 (GAME-201, 2026-12-16 사용자 「즐겨찾기로 들어오면 나가기가 그전에 보던 다른 페이지로 가네」).
// 브라우저 뒤로 가기(history.back)는 즐겨찾기로 들어온 탭에서 클래스플로우가 아닌 예전 페이지로 가 버린다.
// 그래서 「클래스플로우 안에서 들어왔을 때만」 그 화면으로, 아니면 홈으로 보낸다.

/** 들어온 곳이 없을 때(즐겨찾기·주소 직접 입력·바깥 링크·새 탭) 나갈 곳 */
export const VILLAGE_HOME = "/"; // 클래스플로우 첫 화면(2026-12-16 사용자 「클래스플로우 홈페이지로」)
/** 탭마다 기억하는 나갈 곳. 마을 ↔ 훈련장을 오가거나 새로 고침해도 처음 들어온 곳을 잊지 않게 */
export const VILLAGE_EXIT_KEY = "classflow:village-exit";
/** 클래스플로우 화면을 옮길 때마다 적는 「마지막으로 본 화면」(마을·훈련장 제외) */
export const LAST_PAGE_KEY = "classflow:last-page";

/** 마을 쪽 화면(마을·훈련장)인가 — 나갈 곳으로 쓰지 않는다 */
export const isVillagePath = (path: string) => /^\/space(\/|$|\?|#)/.test(path);

/**
 * 나갈 곳을 정한다. null이면 홈(VILLAGE_HOME).
 * - inApp: 같은 문서 안에서(화면 이동으로) 마을에 오기 직전에 본 클래스플로우 화면
 * - referrer: 문서를 새로 연 경우 브라우저가 알려 준 이전 주소
 * - stored: 이 탭에 이미 기억해 둔 나갈 곳
 * - reload: 마을을 새로 고친 것인가(그러면 기억해 둔 곳을 그대로 쓴다)
 */
export function resolveVillageExit({ inApp, referrer, origin, stored, reload = false }: { inApp: string | null; referrer: string; origin: string; stored: string | null; reload?: boolean }): string | null {
  if (inApp && !isVillagePath(inApp)) return inApp;
  if (reload) return stored && !isVillagePath(stored) ? stored : null;
  let ref: URL | null = null;
  try { ref = referrer ? new URL(referrer) : null; } catch { ref = null; }
  if (!ref || ref.origin !== origin) return null; // 즐겨찾기·주소 입력·바깥 사이트
  const path = ref.pathname + ref.search;
  if (isVillagePath(path)) return stored && !isVillagePath(stored) ? stored : null; // 마을·훈련장 안에서 새로 고침·이동
  return path;
}

// ── 브라우저에서만 ──
/** 이 문서(탭을 새로 열거나 새로 고친 뒤 지금까지) 안에서 클래스플로우 화면을 본 적이 있나 */
let seenHere = false;

/** 화면을 옮길 때마다(공통 헤더) 부른다. 마을 쪽 화면은 적지 않는다 */
export function notePage(path: string) {
  if (isVillagePath(path)) return;
  seenHere = true;
  try { sessionStorage.setItem(LAST_PAGE_KEY, path); } catch { /* 기억 못 하면 홈으로 나간다 */ }
}

/** 마을에 들어올 때 부른다. 나갈 곳을 정해 이 탭에 기억한다 */
export function rememberVillageExit() {
  try {
    const exit = resolveVillageExit({
      inApp: seenHere ? sessionStorage.getItem(LAST_PAGE_KEY) : null,
      referrer: document.referrer,
      origin: location.origin,
      stored: sessionStorage.getItem(VILLAGE_EXIT_KEY),
      reload: (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload",
    });
    if (exit) sessionStorage.setItem(VILLAGE_EXIT_KEY, exit); else sessionStorage.removeItem(VILLAGE_EXIT_KEY);
  } catch { /* 저장소를 못 쓰면 홈으로 */ }
}

/** 「← 나가기」: 기억해 둔 클래스플로우 화면, 없으면 홈 */
export function villageExitHref(): string {
  try { return sessionStorage.getItem(VILLAGE_EXIT_KEY) || VILLAGE_HOME; } catch { return VILLAGE_HOME; }
}
