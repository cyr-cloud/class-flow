// 맞짱 타격 대결(GAME-103, 2026-12-07 사용자 「시간 내에 더 많이 때린 사람이 이기는걸로」 · 「지금 이미 6번이 타격이잖아, 그거 이용해서 피하면서 때리기」 · 10초).
// 마을 서버가 때린 수를 센다. 받아들인 뒤 3.8초 카운트다운(사이트 DB의 4초와 맞춘다) → 10초 동안 6번 치기가 상대에게 닿으면 1점.
// 끝나면 서명한 결과를 두 사람에게 주고, 사이트가 확인해 DB(duel_strike_settle)로 발자국을 옮긴다.
export const STRIKE_WAIT = 3800;
export const STRIKE_MS = 10000;

export function newStrike({ a, b, aid, bid }, t) {
  const start = t + STRIKE_WAIT, end = start + STRIKE_MS;
  return { a, b, aid, bid, strike: true, start, end, until: end + 5000, hits: { [a]: 0, [b]: 0 }, sent: false };
}

/** 지금 겨루는 중인 타격 대결에서 이 사람의 상대(아니면 null) */
export function strikeFoe(f, pid, t) {
  if (!f?.strike || f.sent || t < f.start || t > f.end) return null;
  return pid === f.a ? f.b : pid === f.b ? f.a : null;
}

/** 상대에게 닿은 치기만 센다. 센 뒤 점수를 돌려준다 */
export function strikeHit(f, from, to, t) {
  if (!to || strikeFoe(f, from, t) !== to) return false;
  f.hits[from] += 1;
  return true;
}

/** 결과: 이긴 사람 pid(같으면 null)와 서명할 내용 */
export function strikeResult(f, id, t) {
  const ha = f.hits[f.a], hb = f.hits[f.b];
  return { win: ha > hb ? f.a : hb > ha ? f.b : null, body: { duel: id, ids: [f.aid, f.bid], hits: [ha, hb], exp: t + 120000 } };
}
