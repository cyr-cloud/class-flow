// 새해 붉은 양 떼(GAME-335, 2026-12-30 사용자 「1.1 부터는 마을에 눈이 없어지고 붉은 양떼가 돌아다닐 예정임, 붉은 양을 잡아야 새해 선물을 받을수있음」)
// 2027년 1월(한국 시간)에만 마을에 있다. 양 떼가 다니는 길은 시각으로 정해져서 모두의 화면에 거의 같은 자리에 보이고,
// 내가 다가가면 내 화면에서만 살짝 달아난다. 하루 한 번과 뽑기는 DB open_sheep_box가 지킨다
import { RUN, type Spot } from './world.ts';

export const sheepOn = (now = Date.now()) => new Date(now + 9 * 3600_000).toISOString().startsWith('2027-01-');
/** 이만큼 다가가면 달아나고, 이만큼 가까우면 잡는다. 걷는 것보다 빠르고 달리는 것보다는 조금 느리다(2026-12-30 사용자 「양은 조금 잡기 어렵게 빠르게」).
 *  떼에서 FLEE_MAX보다 멀리는 못 가서, 걷기만 하는 사람도 구석으로 몰면 잡는다 */
export const FLEE_NEAR = 260, CATCH_NEAR = 85, FLEE_SPEED = RUN * 0.86, FLEE_MAX = 420;

/** 떼마다 도는 길. 건물, 분수, 벤치를 비켜 간 넓은 길 */
const LOOPS: { path: [number, number][]; count: number; lap: number; from: number }[] = [
  { count: 5, lap: 118_000, from: 0, path: [[2224, 1710], [2391, 1607], [2700, 1562], [3009, 1659], [3124, 1826], [3034, 2019], [2867, 2121], [2546, 2121], [2301, 2031], [2199, 1864]] },
  { count: 4, lap: 133_000, from: 0.35, path: [[1093, 1710], [1131, 1839], [1286, 1916], [1594, 1929], [1851, 1903], [1594, 1864], [1286, 1864], [1106, 2006], [1067, 2314], [1029, 2443], [1003, 2186], [990, 1864]] },
  { count: 4, lap: 126_000, from: 0.7, path: [[3729, 1903], [3883, 1929], [4050, 1903], [4294, 1929], [4346, 2186], [4320, 2417], [4269, 2186], [4294, 1954], [4333, 1851], [4243, 1813], [4050, 1826], [3844, 1839]] },
];
/** 떼 안에서 서로 떨어진 자리 */
const PACK: [number, number][] = [[0, 0], [-88, 34], [-82, -42], [-172, 2], [84, -30]];
const mod1 = (v: number) => ((v % 1) + 1) % 1;
/** 고리 위의 자리(0~1). 모서리를 둥글게(Catmull-Rom) */
function on(path: [number, number][], u: number): Spot {
  const n = path.length, f = mod1(u) * n, i = Math.floor(f), t = f - i, p = (k: number) => path[(i + k + n) % n];
  const mix = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  return { x: mix(p(-1)[0], p(0)[0], p(1)[0], p(2)[0]), y: mix(p(-1)[1], p(0)[1], p(1)[1], p(2)[1]) };
}
/** 걷다가 풀을 뜯다가: 한 바퀴에 여섯 번 쉰다 */
const pace = (u: number) => u - Math.sin(u * 2 * Math.PI * 6) / (2 * Math.PI * 6);

export interface Sheep extends Spot { id: number; left: boolean; /** 풀을 뜯는 중 */ graze: boolean }
export const SHEEP_COUNT = LOOPS.reduce((n, l) => n + l.count, 0);
export function sheepAt(now: number): Sheep[] {
  const out: Sheep[] = [];
  for (const l of LOOPS) {
    for (let k = 0; k < l.count; k++) {
      const u = now / l.lap + l.from - k * 0.004, c = on(l.path, pace(u)), next = on(l.path, pace(u + 0.002));
      const v = Math.hypot(next.x - c.x, next.y - c.y) / (l.lap * 0.002) * 1000;
      const [dx, dy] = PACK[k], wob = now / 2600 + k * 2.1;
      out.push({ id: out.length, x: c.x + dx + Math.sin(wob) * 10, y: c.y + dy + Math.cos(wob * 0.8) * 7, left: next.x < c.x, graze: v < 14 });
    }
  }
  return out;
}

/** 달아나기 시작하면 이만큼 멀어질 때까지 계속 달아나고, 사람이 이보다 멀어져야 제자리로 돌아온다.
 *  시작하는 거리와 멈추는 거리가 같으면 그 경계에서 1초에 18번씩 달아나기와 돌아오기를 되풀이해 앞뒤로 떤다(2027-01-01 사용자 「양들이 겁나 흔들리면서 다녀, 앞뒤로」) */
export const FLEE_STOP = FLEE_NEAR + 90, BACK_FROM = FLEE_STOP + 80, BACK_SPEED = 120;
export interface Away { dx: number; dy: number; run?: boolean }

/** 달아나기: 원래 자리에서 밀려난 만큼(dx, dy)을 고쳐 쓴다. 사람이 멀어지면 걸어서 돌아온다 */
export function flee(at: Spot, off: Away, me: Spot | null, ms: number): boolean {
  const s = Math.min(ms, 100) / 1000, x = at.x + off.dx, y = at.y + off.dy, d = me ? Math.hypot(x - me.x, y - me.y) : Infinity;
  off.run = !!me && d < (off.run ? FLEE_STOP : FLEE_NEAR);
  if (me && off.run) {
    // 곧게만 달아나지 않고 갈지자로 튄다
    const k = FLEE_SPEED * s / (d || 1), z = Math.sin(x / 70 + y / 90) * 0.7, dx = off.dx + ((x - me.x) - (y - me.y) * z) * k, dy = off.dy + ((y - me.y) + (x - me.x) * z) * k, far = Math.hypot(dx, dy), fit = Math.min(1, FLEE_MAX / (far || 1));
    off.dx = dx * fit; off.dy = dy * fit;
    return true;
  }
  const far = Math.hypot(off.dx, off.dy);
  if (d > BACK_FROM && far > 0) { const back = Math.max(0, 1 - BACK_SPEED * s / far); off.dx *= back; off.dy *= back; }
  return false;
}

/** 실제로 움직인 쪽을 본다. 잠깐 멈칫하거나 조금 밀린 것으로는 돌아서지 않고, 한번 돌아서면 0.4초는 그대로 둔다 */
export interface Gait { x: number; y: number; vx: number; speed: number; left: boolean; turned: number }
export function gait(g: Gait, x: number, y: number, t: number, ms: number): Gait {
  const s = Math.max(ms, 1) / 1000, k = Math.min(1, ms / 160), vx = (x - g.x) / s, v = Math.hypot(x - g.x, y - g.y) / s;
  g.vx += (vx - g.vx) * k; g.speed += (v - g.speed) * k; g.x = x; g.y = y;
  if (Math.abs(g.vx) > 9 && g.vx < 0 !== g.left && t - g.turned > 400) { g.left = g.vx < 0; g.turned = t; }
  return g;
}
