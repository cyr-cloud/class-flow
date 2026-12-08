// 마을 게시판 공지 쪽 나누기
/** GAME-121 · 2026-12-08 사용자 「공지는 다 볼수있게해줘, 페이지네이션으로」 「최신을 1번으로」 — 5개씩, 최신이 1번 */
export const NOTICES_PER_PAGE = 5;
export const noticePages = (count: number) => Math.max(1, Math.ceil(count / NOTICES_PER_PAGE));
export function noticePage<T>(notices: T[], page: number): { notice: T; no: number }[] {
  const start = (Math.max(1, Math.min(page, noticePages(notices.length))) - 1) * NOTICES_PER_PAGE;
  return notices.slice(start, start + NOTICES_PER_PAGE).map((notice, i) => ({ notice, no: start + i + 1 }));
}
