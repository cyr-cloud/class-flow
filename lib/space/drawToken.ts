// 그림으로 말해요(GAME-253) 서명. 마을 서버가 서명한 표(제시어 받기 'drawpick' · 순위 'drawrank')를 열고,
// 사이트가 고른 제시어에 서명해('draww') 마을 서버가 정답으로 믿게 한다. 비밀값은 CHAT_TOKEN_SECRET.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { spaceId } from './oxToken.ts';

const mac = (secret: string, text: string) => createHmac('sha256', secret).update(text).digest('base64url');

export interface DrawTicket { game: string; round?: number; rank?: number }

/** 마을 서버 표. 서명 · 주인 · 만료가 다 맞을 때만 내용 */
export function openDrawToken(secret: string, kind: 'drawpick' | 'drawrank', token: unknown, userId: string, now = Date.now()): DrawTicket | null {
  if (typeof token !== 'string' || token.length > 1024) return null;
  const [data, sig, extra] = token.split('.');
  if (!data || !sig || extra !== undefined) return null;
  const want = Buffer.from(mac(secret, `space:${kind}:${data}`)), got = Buffer.from(sig);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  let b: Record<string, unknown>;
  try { b = JSON.parse(Buffer.from(data, 'base64url').toString()); } catch { return null; }
  if (!b || b.id !== spaceId(secret, userId) || typeof b.exp !== 'number' || b.exp <= now) return null;
  if (typeof b.game !== 'string' || !/^[0-9a-f-]{36}$/.test(b.game)) return null;
  if (kind === 'drawpick') return Number.isInteger(b.round) && (b.round as number) >= 1 && (b.round as number) <= 20 ? { game: b.game, round: b.round as number } : null;
  return Number.isInteger(b.rank) && (b.rank as number) >= 1 && (b.rank as number) <= 3 ? { game: b.game, rank: b.rank as number } : null;
}

export interface DrawWord { word: string; /** 다른 정답: 영어 단어의 한글 읽기, 한글 단어의 영어 */ also: string[]; /** 한 줄 뜻 */ mean: string }
/** DB 제시어 한 개. 옛 함수는 글자만, 새 함수(draw_words_pick_full)는 { word, also, mean }을 준다 */
export function readDrawWord(v: unknown): DrawWord | null {
  if (typeof v === 'string') return v ? { word: v, also: [], mean: '' } : null;
  const o = v as { word?: unknown; also?: unknown; mean?: unknown } | null;
  if (!o || typeof o !== 'object' || typeof o.word !== 'string' || !o.word) return null;
  return { word: o.word, also: Array.isArray(o.also) ? o.also.filter((x): x is string => typeof x === 'string' && !!x) : [], mean: typeof o.mean === 'string' ? o.mean : '' };
}
/** 다른 정답이나 뜻이 있으면 그것까지 서명한다. chat-server/space.mjs wordOk와 같다 */
export const signDrawWord = (secret: string, game: string, round: number, { word, also, mean }: DrawWord) => mac(secret, also.length || mean ? `space:draww2:${game}:${round}:${JSON.stringify([word, also, mean])}` : `space:draww:${game}:${round}:${word}`);
