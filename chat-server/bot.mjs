// 마을 꼬마 AI (GAME-56). 4시간마다 나타나(처음 30분 안 아무 때) 누가 잡을 때까지 떠다니고, 가까이에서 먼저 누른 사람이 잡는다.
// 잡은 사람에게만 그 판의 값(해시 사슬의 다음 칸)을 준다. 사이트 DB는 사슬의 끝만 알고 맞춰 본다.
import { createHash, createHmac } from 'node:crypto';

export const SLOT = 4 * 3600 * 1000;
export const BASE = Date.UTC(2026, 11, 1); // DB의 village_bot.base와 같다
export const LENGTH = 20000;
export const STAY = 10 * 60 * 1000; // 나타날 수 있는 늦음 한도(판 시작 30분 + 10분). 한 번 나오면 잡힐 때까지 남는다
export const CATCH = 140; // 걸음 전달이 0.1초쯤 늦는 것을 감안한 거리
export const FLEE = 420; // 걷기(300)보다 빠르고 달리기(510)보다 느리다

const sha = (b) => createHash('sha256').update(b).digest();
/** k번째 판의 값. 여기에 sha256을 k번 하면 chainEnd가 된다 */
export function chainCode(secret, k) {
  let h = createHmac('sha256', secret).update('village-bot').digest();
  for (let i = LENGTH; i > k; i--) h = sha(h);
  return h.toString('hex');
}
export const chainEnd = (secret) => chainCode(secret, 0);
/** 관리자가 부른 것(10분에 하나). DB의 call_last·call_index와 짝이다 */
export const CALL = 600 * 1000;
export const CALLS = 100000;
export const callOf = (t) => Math.floor((t - BASE) / CALL);
export function callCode(secret, n) {
  let h = createHmac('sha256', secret).update('village-bot-call').digest();
  for (let i = CALLS; i > n; i--) h = sha(h);
  return h.toString('hex');
}
export const slotOf = (t) => Math.floor((t - BASE) / SLOT);
/** 그 판에 나타나는 때. 처음 30분 안에서 정해지고 다시 켜도 같다 */
export function appearAt(secret, k) {
  const r = createHmac('sha256', secret).update(`village-bot-when:${k}`).digest().readUInt32BE(0) / 2 ** 32;
  return BASE + k * SLOT + Math.floor(r * 29 * 60 * 1000);
}

/** 떠다니기 한 걸음. 사람이 가까우면 반대로 달아나고, 벽과 조용한 곳에서는 돌아선다 */
export function drift(b, people, dt, area, quiet, rnd = Math.random) {
  let near = null, far = 280;
  for (const p of people) {
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (!p.focus && d < far) { near = p; far = d; }
  }
  if (near) {
    const a = Math.atan2(b.y - near.y, b.x - near.x);
    // 똑바로만 달아나면 구석에 박히므로 조금씩 휜다
    b.bend = (b.bend ?? 0) + (rnd() - 0.5) * 0.5;
    b.bend = Math.max(-0.7, Math.min(0.7, b.bend));
    b.dir = a + b.bend;
    b.speed = FLEE;
  } else if ((b.turn = (b.turn ?? 0) - dt) <= 0) {
    b.dir = rnd() * Math.PI * 2;
    b.turn = 1.5 + rnd() * 3;
    b.speed = 210;
  }
  const ok = (x, y) => x > area.left + 60 && x < area.right - 60 && y > area.top + 120 && y < area.bottom - 60 && !quiet.some((q) => x > q.left - 30 && x < q.right + 30 && y > q.top - 30 && y < q.bottom + 30);
  for (const off of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI]) {
    const x = b.x + Math.cos(b.dir + off) * b.speed * dt, y = b.y + Math.sin(b.dir + off) * b.speed * dt;
    if (!ok(x, y)) continue;
    if (Math.abs(x - b.x) > 0.5) b.left = x < b.x;
    b.x = x; b.y = y; b.dir += off;
    return;
  }
}
/** 나타날 수 있는 자리: 광장·카페·무대·연못 */
export const SPOTS = [[1000, 2300], [3300, 2300], [1800, 2450], [2420, 2450], [2100, 1200], [1500, 1470], [2700, 1470], [2100, 600]];
