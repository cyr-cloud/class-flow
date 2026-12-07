// 맞짱 타격 대결(GAME-103) 결과 확인. 마을 서버(chat-server/strike.mjs)가 센 때린 수에 서명한 표를 연다.
// 'server-only'를 붙이지 않은 건 node 테스트에서 바로 부르려고다. 화면 코드에서는 부르지 않는다.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { spaceId } from '../space/oxToken.ts';

export interface StrikeTicket { duel: string; ids: [string, string]; hits: [number, number] }

/** 서명·만료·모양이 맞고, 부른 사람이 두 사람 중 하나일 때만 내용 */
export function openStrikeToken(secret: string, token: unknown, userId: string, now = Date.now()): StrikeTicket | null {
  if (typeof token !== 'string' || token.length > 1024) return null;
  const [data, sig, extra] = token.split('.');
  if (!data || !sig || extra !== undefined) return null;
  const want = Buffer.from(createHmac('sha256', secret).update(`space:strike:${data}`).digest('base64url')), got = Buffer.from(sig);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  let b: Record<string, unknown>;
  try { b = JSON.parse(Buffer.from(data, 'base64url').toString()); } catch { return null; }
  if (!b || typeof b !== 'object' || typeof b.exp !== 'number' || b.exp <= now || typeof b.duel !== 'string') return null;
  const ids = b.ids, hits = b.hits;
  if (!Array.isArray(ids) || ids.length !== 2 || !ids.every((x) => typeof x === 'string')) return null;
  if (!Array.isArray(hits) || hits.length !== 2 || !hits.every((n) => Number.isInteger(n) && n >= 0 && n <= 200)) return null;
  if (!ids.includes(spaceId(secret, userId))) return null;
  return { duel: b.duel, ids: ids as [string, string], hits: hits as [number, number] };
}

/** 대결 표의 p1·p2 순서로 때린 수를 맞춘다(마을 서버는 계정 번호를 모른다) */
export function hitsInOrder(secret: string, t: StrikeTicket, p1: string, p2: string): [number, number] | null {
  const i1 = t.ids.indexOf(spaceId(secret, p1)), i2 = t.ids.indexOf(spaceId(secret, p2));
  if (i1 < 0 || i2 < 0 || i1 === i2) return null;
  return [t.hits[i1], t.hits[i2]];
}
