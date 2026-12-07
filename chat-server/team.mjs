// 오피스 팀 구역 잠그기 · 팀 화면 공유 (2026-12-07 사용자 「오피스방 잠그는거랑 팀원끼리 화면공유는 반영해볼만한듯, 팀플할때 필요할거같아」)
// 사용자 결정: 잠그기 = 구역 안에 있는 사람 누구나 잠그고 풀 수 있고, 잠근 때 안에 있던 사람만 드나든다. 모두 나가면 저절로 풀린다.
// 화면 공유 = 같은 팀 구역 안 사람에게만, 한 구역에 한 명씩, 보는 사람 6명까지(서버 없이 공유하는 사람 컴퓨터에서 바로 보냄, WebRTC).
// 이 서버는 누가 잠갔는지·누가 공유 중인지 기억하고, 브라우저끼리 연결할 신호만 같은 구역 사람 사이에 건네준다(화면 자체는 지나가지 않는다).

/** 공유 화면을 보는 사람 수 상한(공유하는 사람 컴퓨터가 직접 보내서 많으면 느려진다) */
export const SHARE_VIEWERS = 6;
/** 신호 한 번의 크기 상한(SDP·ICE 글자) */
export const RTC_MAX = 16000;

/** 이 사람이 잠긴 구역 zone에 들어갈 수 없는가 */
export function lockedOut(locks, zone, pid) {
  const allow = zone ? locks[zone] : null;
  return !!allow && !allow.includes(pid);
}

/** 아무도(허락된 사람이) 안에 없는 잠금은 푼다. people: [{ pid, zone }]. 바뀐 구역 목록을 돌려준다 */
export function tidyLocks(locks, people) {
  const freed = [];
  for (const [zone, allow] of Object.entries(locks)) {
    if (!people.some((p) => p.zone === zone && allow.includes(p.pid))) { delete locks[zone]; freed.push(zone); }
  }
  return freed;
}

/** 공유하는 사람이 그 구역을 떠났으면 공유를 끝낸다. 끝난 구역 목록을 돌려준다 */
export function tidyShares(shares, people) {
  const ended = [];
  for (const [zone, pid] of Object.entries(shares)) {
    if (!people.some((p) => p.pid === pid && p.zone === zone)) { delete shares[zone]; ended.push(zone); }
  }
  return ended;
}

/** 신호를 건네도 되는가: 둘이 같은 팀 구역에 있고, 그 구역에서 둘 중 하나가 공유 중이다 */
export function mayRelay(shares, from, to) {
  if (!from?.zone || from.zone !== to?.zone || from.pid === to.pid) return false;
  const sharer = shares[from.zone];
  return sharer === from.pid || sharer === to.pid;
}

/** 신호 내용이 알맞은가(종류와 크기만 본다) */
export function okSignal(data) {
  if (!data || typeof data !== 'object' || !['want', 'offer', 'answer', 'ice', 'bye'].includes(data.type)) return false;
  try { return JSON.stringify(data).length <= RTC_MAX; } catch { return false; }
}
