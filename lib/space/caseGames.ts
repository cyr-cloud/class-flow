// 사건 파일의 쉬어 가는 게임 규칙(GAME-299). 2026-12-28 사용자 「너무 스도쿠만 많이 넣지말고 가로세로 퀴즈(수업용어 관련), 한붓그리기,
// 같은 과일 세개 맞춰서 터뜨리기, 그림만 보고 맞추기 등등」 「종류 다양하게, 지루하지않게」. 화면과 시험이 함께 쓰는 계산만 둔다.

/** 씨앗이 같으면 늘 같은 차례로 나오는 0 이상 1 미만의 수. [수, 다음 씨앗] */
export const roll = (seed: number): [number, number] => { const s = (seed * 16807) % 2147483647; return [s / 2147483647, s]; };

// ── 세 개 맞춰 터뜨리기: 칸마다 그림 번호, 한 줄로 이어 붙인 배열
export interface Fruit { g: number[]; seed: number }
export function matches(g: number[], w: number, h: number): Set<number> {
  const out = new Set<number>();
  const run = (at: (i: number) => number, n: number) => { for (let i = 0; i < n;) { let j = i + 1; while (j < n && g[at(j)] === g[at(i)]) j++; if (j - i >= 3) for (let k = i; k < j; k++) out.add(at(k)); i = j; } };
  for (let y = 0; y < h; y++) run((x) => y * w + x, w);
  for (let x = 0; x < w; x++) run((y) => y * w + x, h);
  return out;
}
export const near = (a: number, b: number, w: number) => (Math.abs(a - b) === w) || (Math.abs(a - b) === 1 && Math.floor(a / w) === Math.floor(b / w));
export const swap = (g: number[], a: number, b: number) => g.map((v, i) => (i === a ? g[b] : i === b ? g[a] : v));
/** 바꾸면 터지는 두 칸. 없으면 null */
export function findMove(g: number[], w: number, h: number): [number, number] | null {
  for (let i = 0; i < w * h; i++) for (const j of [i + 1, i + w]) if (j < w * h && near(i, j, w) && g[i] !== g[j] && matches(swap(g, i, j), w, h).size) return [i, j];
  return null;
}
/** 터진 칸을 비우고, 위의 것을 내리고, 새것을 채운다 */
export function drop(f: Fruit, gone: Set<number>, w: number, h: number, kinds: number): Fruit {
  const g = [...f.g]; let seed = f.seed;
  for (let x = 0; x < w; x++) {
    const col: number[] = []; for (let y = h - 1; y >= 0; y--) if (!gone.has(y * w + x)) col.push(g[y * w + x]);
    while (col.length < h) { const [r, s] = roll(seed); seed = s; col.push(Math.floor(r * kinds)); }
    for (let y = h - 1, k = 0; y >= 0; y--, k++) g[y * w + x] = col[k];
  }
  return { g, seed };
}
/** 처음부터 터져 있지 않고, 움직일 곳이 있는 판 */
export function newFruit(seed: number, w: number, h: number, kinds: number): Fruit {
  let s = seed;
  for (;;) {
    const g: number[] = [];
    while (g.length < w * h) { const i = g.length, [r, n] = roll(s); s = n; const v = Math.floor(r * kinds); if ((i % w > 1 && g[i - 1] === v && g[i - 2] === v) || (i >= 2 * w && g[i - w] === v && g[i - 2 * w] === v)) continue; g.push(v); }
    if (findMove(g, w, h)) return { g, seed: s };
  }
}

// ── 한붓그리기: 모든 선을 한 번씩만 지난다
export type Line = [number, number];
const same = (a: Line, x: number, y: number) => (a[0] === x && a[1] === y) || (a[0] === y && a[1] === x);
/** 지나온 점의 차례로 그어진 선 번호 */
export const drawn = (path: number[], lines: Line[]) => new Set(path.slice(1).map((p, i) => lines.findIndex((l) => same(l, path[i], p))));
/** 다음 점으로 갈 수 있나 */
export const canDraw = (path: number[], to: number, lines: Line[]) => { if (!path.length) return true; const k = lines.findIndex((l) => same(l, path[path.length - 1], to)); return k >= 0 && !drawn(path, lines).has(k); };
/** 한 번에 그릴 수 있는 그림인가. 시작해야 하는 점(없으면 아무 데서나)을 돌려준다 */
export function strokeStarts(n: number, lines: Line[]): number[] | null {
  const deg = Array<number>(n).fill(0); for (const [a, b] of lines) { deg[a]++; deg[b]++; }
  const seen = new Set([lines[0][0]]); for (let k = 0; k < n; k++) for (const [a, b] of lines) if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); }
  const odd = deg.flatMap((d, i) => (d % 2 ? [i] : []));
  return seen.size === n && odd.length <= 2 && !lines.some((l, i) => l[0] === l[1] || lines.some((m, j) => j > i && same(m, l[0], l[1]))) ? odd : null;
}

// ── 불 모두 끄기: 누르면 그 칸과 위아래 왼쪽 오른쪽이 함께 바뀐다
export const press = (lit: number[], i: number, n: number) => lit.map((v, k) => (k === i || near(i, k, n) ? 1 - v : v));

// ── 소리 따라 하기: 판마다 하나씩 길어진다
export function tune(seed: number, pads: number, len: number): number[] { let s = seed; const out: number[] = []; while (out.length < len) { const [r, n] = roll(s); s = n; const v = Math.floor(r * pads); if (out.length > 1 && out[out.length - 1] === v && out[out.length - 2] === v) continue; out.push(v); } return out; }

// ── 낱말: 띄어쓰기와 대소문자는 따지지 않는다
export const plainWord = (v: string) => v.normalize('NFC').replace(/[\s·.,!?「」'"-]/g, '').toLowerCase();

// ── 관 돌려 잇기: 칸마다 뚫린 쪽(위1 오른쪽2 아래4 왼쪽8). 바른 판은 한 줄기로 모두 이어진 나무
const SIDE = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]] as const;
export const turn = (m: number) => ((m << 1) & 15) | (m >> 3);
export function newPipes(seed: number, w: number, h: number): { goal: number[]; start: number[]; from: number } {
  let s = seed; const rnd = (n: number) => { const [r, k] = roll(s); s = k; return Math.floor(r * n); };
  const goal = Array<number>(w * h).fill(0), from = Math.floor(h / 2) * w, inn = [from];
  while (inn.length < w * h) {
    const c = inn[rnd(inn.length)], [dx, dy, a, b] = SIDE[rnd(4)], x = (c % w) + dx, y = Math.floor(c / w) + dy, to = y * w + x;
    if (x < 0 || y < 0 || x >= w || y >= h || inn.includes(to) || goal[c].toString(2).replace(/0/g, '').length > 2) continue;
    goal[c] |= a; goal[to] |= b; inn.push(to);
  }
  const start = goal.map((m) => { let v = m; for (let k = rnd(4); k > 0; k--) v = turn(v); return v; });
  return { goal, start: flow(start, w, h, from).size === w * h ? start.map(turn) : start, from };
}
/** 물이 닿는 칸 */
export function flow(g: number[], w: number, h: number, from: number): Set<number> {
  const on = new Set([from]), go = [from];
  while (go.length) { const c = go.pop()!; for (const [dx, dy, a, b] of SIDE) { const x = (c % w) + dx, y = Math.floor(c / w) + dy, to = y * w + x; if (x >= 0 && y >= 0 && x < w && y < h && g[c] & a && g[to] & b && !on.has(to)) { on.add(to); go.push(to); } } }
  return on;
}

// ── 명령 블록: F 앞으로 · L 왼쪽으로 돌기 · R 오른쪽으로 돌기 · P 묶음 부르기
export type Step = 'F' | 'L' | 'R' | 'P';
export interface Bot { x: number; y: number; d: number; hit?: boolean; got: number }
/** map 의 S 시작(오른쪽을 본다) · * 들를 곳 · # 벽. 걸음마다의 모습을 돌려준다 */
export function runBot(map: string[], main: Step[], pack: Step[]): { trail: Bot[]; ok: boolean } {
  const y0 = map.findIndex((r) => r.includes('S')), all = map.join('').split('*').length - 1, seen = new Set<string>();
  let b: Bot = { x: map[y0].indexOf('S'), y: y0, d: 1, got: 0 }; const trail = [b];
  for (const c of main.flatMap((k) => (k === 'P' ? pack.filter((x) => x !== 'P') : [k]))) {
    if (c === 'F') { const x = b.x + [0, 1, 0, -1][b.d], y = b.y + [-1, 0, 1, 0][b.d], at = map[y]?.[x]; if (!at || at === '#') { trail.push({ ...b, hit: true }); return { trail, ok: false }; } if (at === '*') seen.add(`${x},${y}`); b = { x, y, d: b.d, got: seen.size }; }
    else b = { ...b, d: (b.d + (c === 'R' ? 1 : 3)) % 4 };
    trail.push(b); if (seen.size === all) return { trail, ok: true };
  }
  return { trail, ok: false };
}

// ── 숫자 야구 자물쇠
export function secret(seed: number, len: number, max: number): number[] { let s = seed; const out: number[] = []; while (out.length < len) { const [r, n] = roll(s); s = n; const v = 1 + Math.floor(r * max); if (!out.includes(v)) out.push(v); } return out; }
export const judge = (a: number[], b: number[]) => ({ hit: a.filter((v, i) => v === b[i]).length, near: a.filter((v, i) => v !== b[i] && b.includes(v)).length });

// ── 암호판: 알파벳을 몇 칸 민다
export const shift = (t: string, k: number) => t.replace(/[A-Z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 65 + k + 260) % 26) + 65));
/** 늘 같은 차례로 섞기 */
export function mix<T>(list: T[], seed: number): T[] { const a = [...list]; let s = seed; for (let i = a.length - 1; i > 0; i--) { const [r, n] = roll(s); s = n; const j = Math.floor(r * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
