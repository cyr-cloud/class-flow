// 발표 무대 전광판 (GAME-60). 자리는 무대 그림의 흰 막과 맞춘다. 서버(chat-server/screen.mjs)와 같은 값은 시험으로 맞춘다.
export const SPOT = { x: 3400, y: 2230 };
export const NEAR = 620;
/** 재생 화면 가운데와 크기(유튜브 규정: 200px 이상) */
export const BOARD = { x: 3401, y: 1818, w: 356, h: 200 };

export interface ScreenState {
  now: { n: number; v: string; title: string; by: string | null; ms: number } | null;
  queue: { n: number; title: string; by: string | null; on?: boolean }[];
  votes: number; /** 이전 곡 표 */ backs?: number; need: number;
}

/** 유튜브 링크 → 영상 번호. 아니면 null */
export function videoId(link: string): string | null {
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`); } catch { return null; }
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  const part = u.pathname.split('/').filter(Boolean);
  const id = host === 'youtu.be' ? part[0] : host === 'youtube.com' || host === 'youtube-nocookie.com' ? (part[0] === 'watch' ? u.searchParams.get('v') : ['shorts', 'live', 'embed'].includes(part[0] ?? '') ? part[1] : null) : null;
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
