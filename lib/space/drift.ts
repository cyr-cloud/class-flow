// 우주 연구소의 둥둥 떠다니기(GAME-350). 걷기와 최고 속도는 같고, 시작과 멈춤만 부드럽다.
// 화면 코드 없이 숫자만 다뤄서 시험판과 마을이 같은 계산을 쓴다

export type Drift = { x: number; y: number; vx: number; vy: number };
/** up: 빨라지는 데 걸리는 정도(초), down: 손을 뗀 뒤 느려지는 정도(초), bounce: 벽에서 되튀는 비율 */
export type Feel = { up: number; down: number; bounce: number };

export const FEELS = {
  soft: { up: 0.09, down: 0.08, bounce: 0.2 },
  mid: { up: 0.14, down: 0.14, bounce: 0.35 },
  far: { up: 0.24, down: 0.34, bounce: 0.5 },
} as const satisfies Record<string, Feel>;

/** 이보다 느리면 멈춘 것으로 친다(px/초) */
const STILL = 9;
/** 가까이 온 목표 앞에서 속도를 줄이는 정도. 남은 거리 × 이 값이 속도의 위 끝이다 */
const EASE = 4.2;

/** 한 장면만큼 움직인다. want는 가고 싶은 속도(px/초), near는 문이나 시설 가까이(빨리 멈춘다), free는 갈 수 있는 자리인지 */
export function drift(p: Drift, want: { x: number; y: number }, dt: number, feel: Feel, free: (x: number, y: number) => boolean, near = false): { hit: boolean } {
  const going = want.x !== 0 || want.y !== 0;
  const k = 1 - Math.exp(-dt / ((going ? feel.up : feel.down) * (near ? 0.5 : 1)));
  p.vx += (want.x - p.vx) * k;
  p.vy += (want.y - p.vy) * k;
  if (!going && Math.hypot(p.vx, p.vy) < STILL) { p.vx = 0; p.vy = 0; }
  // 한 번에 멀리 가면 얇은 벽을 넘을 수 있어 나눠서 간다
  const n = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy) * dt / 12));
  let hit = false;
  for (let i = 0; i < n; i++) {
    const nx = p.x + p.vx * dt / n, ny = p.y + p.vy * dt / n;
    if (free(nx, p.y)) p.x = nx; else if (p.vx) { p.vx *= -feel.bounce; hit = true; }
    if (free(p.x, ny)) p.y = ny; else if (p.vy) { p.vy *= -feel.bounce; hit = true; }
  }
  return { hit };
}

/** 누른 곳까지 갈 때의 속도. 가까워지면 저절로 줄어서 지나치지 않는다. 다 왔으면 null */
export function toward(p: Drift, to: { x: number; y: number }, max: number): { x: number; y: number } | null {
  const dx = to.x - p.x, dy = to.y - p.y, d = Math.hypot(dx, dy);
  if (d < 6) return null;
  const v = Math.min(max, Math.max(40, d * EASE));
  return { x: dx / d * v, y: dy / d * v };
}

/** 몸의 기울기(도). 가는 쪽으로 최고 속도에서 max만큼 */
export const lean = (vx: number, top: number, max = 11) => Math.max(-max, Math.min(max, vx / top * max));
/** 가만히 있을 때 오르내리는 높이(px). 사람마다 시작이 달라 한꺼번에 움직이지 않는다 */
export const bob = (ms: number, seed: number, high = 7) => Math.sin(ms / 1000 * 1.9 + seed * 2.4) * high;
