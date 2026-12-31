// 오피스 팀 통화(GAME-357, 2026-12-31 사용자 「팀구역 내에서 각자 화면이랑 음성, 카메라도 공유가능하도록」 「줌이나 구글미트처럼 개인이 자기 마이크나 카메라를 껐다키는거」)
// 소리와 화면은 이 서버를 지나지 않는다(Cloudflare 중계). 이 서버는 누가 어느 팀 구역에 있는지 확인하고, 누가 무엇을 켰는지만 같은 구역 사람에게 알린다. 저장하지 않는다.
import { createHmac, timingSafeEqual } from 'node:crypto';

/** 한 구역에서 함께 통화하는 사람 수 */
export const CALL_MAX = 10;
export const CALL_TICKET_MS = 2 * 60 * 1000;

/** 사이트가 서명한 내 중계 연결(보내기, 받기)을 연다. 다른 사람이나 다른 구역의 것이면 null */
export function openCallSession(secret, token, me, now) {
  if (typeof token !== 'string' || token.length > 1024) return null;
  const [data, sig, extra] = token.split('.');
  if (!data || !sig || extra !== undefined) return null;
  const want = createHmac('sha256', secret).update(`space:callses:${data}`).digest(), got = Buffer.from(sig, 'base64url');
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  let b; try { b = JSON.parse(Buffer.from(data, 'base64url').toString()); } catch { return null; }
  return b && b.pid === me.pid && b.room === me.room && b.zone === me.zone && b.exp > now && typeof b.session === 'string' ? b.session : null;
}

/** 같은 구역 사람에게 보내는 목록. 받기 연결은 알리지 않는다 */
const step = (v) => (Number.isInteger(v) && v > 0 && v < 1e6 ? v : 0);
/** 켠 것마다 번호. 껐다 켜면 번호가 올라가고 0은 꺼짐 */
export const callOn = (m) => ({ mic: step(m.mic), cam: step(m.cam), screen: step(m.screen) });
export const callView = (calls, zone) => Object.entries(calls[zone] ?? {}).map(([pid, c]) => ({ pid, session: c.push, mic: c.mic, cam: c.cam, screen: c.screen }));
/** 밖에서 보이는 것: 구역마다 통화 중인 사람 수와 화면을 켠 사람이 있는지 */
export const callZones = (calls) => Object.fromEntries(Object.entries(calls).map(([zone, m]) => [zone, { n: Object.keys(m).length, screen: Object.values(m).some((c) => c.screen > 0) }]));

/** 구역을 떠난 사람을 통화에서 뺀다. 뺀 사람들을 돌려준다 */
export function tidyCalls(calls, people) {
  const at = new Map(people.map((p) => [p.pid, p.zone])), gone = [];
  for (const [zone, m] of Object.entries(calls)) {
    for (const pid of Object.keys(m)) if (at.get(pid) !== zone) { gone.push({ zone, pid, ...m[pid] }); delete m[pid]; }
    if (!Object.keys(m).length) delete calls[zone];
  }
  return gone;
}
