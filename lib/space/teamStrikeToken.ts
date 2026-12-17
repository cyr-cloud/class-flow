// 팀 타격 대결(GAME-206) 서명. 사이트가 시작표('teamstrikego': 누가 어느 팀으로 참가했는지와 겨루는 시간)에 서명해 마을 서버가 믿게 하고,
// 마을 서버가 센 결과('teamstrike': 방마다 하나)를 확인한다. 비밀값은 CHAT_TOKEN_SECRET(입장권과 같다).
// 'server-only'를 붙이지 않은 건 node 테스트에서 바로 부르려고다. 화면 코드에서는 부르지 않는다.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { spaceId } from './oxToken.ts';

const mac = (secret: string, text: string) => createHmac('sha256', secret).update(text).digest('base64url');

/** 시작표. players: 참가자의 계정 번호와 편(1 신청한 팀 · 2 받은 팀). 마을 서버에는 풀 수 없는 값만 간다 */
export function signTeamStrikeGo(secret: string, duel: string, players: { user_id: string; side: number }[], start: number, end: number): string {
  const ids = (side: number) => players.filter((p) => p.side === side).map((p) => spaceId(secret, p.user_id));
  const data = Buffer.from(JSON.stringify({ duel, a: ids(1), b: ids(2), start, end })).toString('base64url');
  return `${data}.${mac(secret, `space:teamstrikego:${data}`)}`;
}

export interface TeamStrikeResult { duel: string; room: number; hits: [number, number] }

/** 마을 서버가 서명한 결과를 연다. 서명·만료·모양이 맞을 때만 내용 */
export function openTeamStrikeResult(secret: string, token: unknown, now = Date.now()): TeamStrikeResult | null {
  if (typeof token !== 'string' || token.length > 1024) return null;
  const [data, sig, extra] = token.split('.');
  if (!data || !sig || extra !== undefined) return null;
  const want = Buffer.from(mac(secret, `space:teamstrike:${data}`)), got = Buffer.from(sig);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  let b: Record<string, unknown>;
  try { b = JSON.parse(Buffer.from(data, 'base64url').toString()); } catch { return null; }
  if (!b || typeof b !== 'object' || typeof b.exp !== 'number' || b.exp <= now || typeof b.duel !== 'string') return null;
  const hits = b.hits, room = b.room;
  if (typeof room !== 'number' || !Number.isInteger(room) || room < 1 || room > 99) return null;
  if (!Array.isArray(hits) || hits.length !== 2 || !hits.every((n) => Number.isInteger(n) && n >= 0 && n <= 5000)) return null;
  return { duel: b.duel, room, hits: hits as [number, number] };
}
