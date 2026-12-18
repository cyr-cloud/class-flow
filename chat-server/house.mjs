import { createHmac, timingSafeEqual } from 'node:crypto';

// 집 출입(GAME-214, 2026-12-18 사용자 「집 접속시 초대할 사람 필터링 하는 기능도 있음 좋겠어, 기본값은 누구나 출입가능이고,
// 집안에서 나만, 초대받은 사람만 변경 가능하도록」). 마을 서버는 집 DB를 읽지 않으므로, 사이트가 DB로 확인하고 서명한 표만 믿는다.
// - 들어가기 표(hpass): 이 사람이 이 집에 지금 들어가도 된다. 2분 안에 써야 한다
// - 출입 표(hpol): 집주인이 출입을 바꿨다. 안에 있는 사람 가운데 더는 못 들어올 사람을 문 앞으로 내보낸다

export const ENTRY_MODES = ['all', 'me', 'invited'];

function readSigned(ticket, secret, kind) {
  if (typeof ticket !== 'string' || ticket.length > 4096) throw Error('표가 올바르지 않아요.');
  const [data, signature, extra] = ticket.split('.');
  const expected = createHmac('sha256', secret).update(`${kind}:${data || ''}`).digest('base64url');
  if (extra || !signature || signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw Error('표가 올바르지 않아요.');
  return JSON.parse(Buffer.from(data, 'base64url').toString());
}

/** 들어가기 표: 본인 것 · 그 집 것 · 기한 안일 때만 */
export function verifyHousePass(ticket, secret, actorId, house, t = Date.now()) {
  const d = readSigned(ticket, secret, 'hpass');
  if (d.id !== actorId || d.house !== house || !Number.isFinite(d.exp) || d.exp <= t) throw Error('표가 올바르지 않아요.');
  return d;
}

/** 출입 표: 집주인 본인이 낸 것 · 기한 안일 때만. allow는 초대받은 사람(풀 수 없는 값), team은 집주인 팀(없으면 '') */
export function verifyHousePolicy(ticket, secret, actorId, t = Date.now()) {
  const d = readSigned(ticket, secret, 'hpol');
  if (d.owner !== actorId || typeof d.house !== 'string' || !ENTRY_MODES.includes(d.mode) || !Array.isArray(d.allow) || d.allow.length > 30 ||
    !d.allow.every((x) => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x)) || typeof d.team !== 'string' || !Number.isFinite(d.exp) || d.exp <= t) throw Error('표가 올바르지 않아요.');
  return d;
}

/** 이 사람이 출입 표대로 그 집에 있어도 되는가 */
export function mayStay(policy, p) {
  if (p.id === policy.owner || policy.mode === 'all') return true;
  if (policy.mode === 'me') return false;
  return policy.allow.includes(p.id) || (policy.team !== '' && p.team === policy.team);
}
