// 메인 배너 소식의 유효 기간(2026-12-07 사용자 「메인 배너의 경우 모서리에 올린 날짜도 작게 적어두고, 일주일 지난건 내려」).
// 새 소식은 올린 날부터 7일(올린 날 포함) 동안만 보인다. keep 표시(마을 소개·상시 이벤트·기간 한정·소개 영상)는 그대로 둔다.

export const NEWS_DAYS = 7;

/** 한국 시간 오늘 YYYY-MM-DD */
export const todayKst = (now = Date.now()) => new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10);

/** 올린 날로부터 지난 날 수 */
export const daysSince = (posted: string, today: string) => Math.round((Date.parse(today) - Date.parse(posted)) / 86400000);

export const fresh = (s: { posted: string; keep?: boolean }, today = todayKst()) => !!s.keep || daysSince(s.posted, today) < NEWS_DAYS;

/** 새 소식이 뜸해도 배너가 비지 않게 남겨 둘 최신 소식 수(2026-12-29 사용자 「그동안의 배너들이 다 없어졌네? 예전 배너만 남고」) */
export const NEWS_MIN = 6;
/** 보여 줄 배너: 상시 배너와 7일 안의 소식. 7일 안의 소식이 NEWS_MIN보다 적으면 최신순으로 채운다. 차례는 받은 그대로 */
export function liveNews<T extends { posted: string; keep?: boolean }>(list: T[], today = todayKst()): T[] {
  const latest = new Set(list.filter((s) => !s.keep).sort((a, b) => b.posted.localeCompare(a.posted)).slice(0, NEWS_MIN));
  return list.filter((s) => fresh(s, today) || latest.has(s));
}

/** 12/7 처럼 */
export const monthDay = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
