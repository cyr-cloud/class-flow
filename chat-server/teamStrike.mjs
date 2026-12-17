// 팀 타격 대결(GAME-206, 2026-12-17 사용자 「팀 타격 대결도 만들어줘」).
// 사이트가 서명한 시작표(누가 어느 팀으로 참가했는지, 언제부터 언제까지)를 참가자 한 명이 가져오면, 이 서버가 그 시간 동안
// 6번 치기가 상대 팀 참가자에게 닿은 수를 팀별로 센다. 끝나면 서명한 결과(방마다 하나)를 참가자에게 주고, 사이트가 확인해 DB로 정산한다.
// 사람은 입장권 id(계정을 풀 수 없는 값)로만 안다.
import { createHmac, timingSafeEqual } from 'node:crypto';

/** 겨루는 시간 상한(시작표가 이보다 길면 받지 않는다) */
export const TEAM_STRIKE_MAX_MS = 60000;
const ID = /^[a-f0-9]{64}$/, DUEL = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** 시작표를 연다. 서명·모양·시간이 맞을 때만 내용({ duel, a, b, start, end }) */
export function openTeamStrikeGo(secret, token, t) {
  if (typeof token !== 'string' || token.length > 12000) return null;
  const [data, sig, extra] = token.split('.');
  if (!data || !sig || extra !== undefined) return null;
  const want = Buffer.from(createHmac('sha256', secret).update(`space:teamstrikego:${data}`).digest('base64url')), got = Buffer.from(sig);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  let b;
  try { b = JSON.parse(Buffer.from(data, 'base64url').toString()); } catch { return null; }
  if (!b || typeof b !== 'object' || typeof b.duel !== 'string' || !DUEL.test(b.duel)) return null;
  if (!Number.isFinite(b.start) || !Number.isFinite(b.end) || b.end <= b.start || b.end - b.start > TEAM_STRIKE_MAX_MS || b.end <= t || b.start > t + 60000) return null;
  for (const list of [b.a, b.b]) if (!Array.isArray(list) || list.length < 1 || list.length > 60 || !list.every((x) => typeof x === 'string' && ID.test(x))) return null;
  if (b.a.some((x) => b.b.includes(x))) return null;
  return { duel: b.duel, a: b.a, b: b.b, start: b.start, end: b.end };
}

export function newTeamStrike(go) {
  return { id: go.duel, a: new Set(go.a), b: new Set(go.b), start: go.start, end: go.end, hits: [0, 0], sent: false };
}

/** 이 사람(입장권 id)의 편: 0 신청한 팀 · 1 받은 팀 · -1 참가자 아님 */
export const teamStrikeSide = (f, id) => (f.a.has(id) ? 0 : f.b.has(id) ? 1 : -1);

/** 지금 겨루는 중이고 이 사람이 참가자인가 */
export function teamStrikeOn(f, id, t) {
  return !!f && !f.sent && t >= f.start && t <= f.end && teamStrikeSide(f, id) >= 0;
}

/** 상대 팀 참가자에게 닿은 치기만 센다 */
export function teamStrikeHit(f, fromId, toId, t) {
  if (!toId || !teamStrikeOn(f, fromId, t)) return false;
  const from = teamStrikeSide(f, fromId), to = teamStrikeSide(f, toId);
  if (to < 0 || to === from) return false;
  f.hits[from] += 1;
  return true;
}

/** 서명할 결과 */
export const teamStrikeResult = (f, room, t) => ({ duel: f.id, room, hits: [...f.hits], exp: t + 120000 });
