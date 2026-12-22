// 그림으로 말해요(GAME-253) 서명. 마을 서버가 서명한 표(제시어 받기 'drawpick' · 순위 'drawrank')를 열고,
// 사이트가 고른 제시어에 서명해('draww') 마을 서버가 정답으로 믿게 한다. 비밀값은 CHAT_TOKEN_SECRET.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { spaceId } from './oxToken';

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

export const signDrawWord = (secret: string, game: string, round: number, word: string) => mac(secret, `space:draww:${game}:${round}:${word}`);
