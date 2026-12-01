// 처음 가입한 사람이 어디로 가야 하는지 알려 주기 (ONB-03, 2026-12-01 사용자 요청)

/** 첫 화면에서 가입했으면 마이페이지로. 강의·수업에서 왔으면 보던 곳으로 그대로 돌려보낸다 */
export function afterSignupPath(next: string): string {
  return next === "/" ? "/me" : next;
}

// 수업 중이거나 이미 마이페이지에 있거나 마을 안이면 말풍선으로 가리지 않는다
const QUIET = /^\/(student|teacher|me|space|login|auth|admin)(\/|$)/;

/** 헤더 프로필 아래 「첫 캐릭터 알이 도착했어요」 말풍선을 띄울 화면인가 */
export function showEggHint(pathname: string): boolean {
  return !QUIET.test(pathname);
}

const KEY = "classflow:egg-hint-closed";
/** ×로 닫으면 이번 방문 동안만 숨긴다. 알을 열 때까지 프로필의 점은 남는다 */
export const eggHint = {
  closed(): boolean { try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; } },
  close(): void { try { sessionStorage.setItem(KEY, "1"); } catch { /* 이번 화면에서만 숨는다 */ } },
};
