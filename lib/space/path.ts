/**
 * 누른 곳까지 막힌 곳을 돌아가는 길 찾기(2026-12-20 학생 요청 「클릭했을때 앞에 가로막는거 있으면 돌아가도록」
 * 「돌아서라도 찍은 좌표에 가야하는거 아니냐」, 사용자 「막힌 곳 돌아가기」).
 *
 * - 지도를 CELL 칸으로 나눠 A*로 찾고, 서로 곧게 보이는 점은 건너뛰어 꺾는 점만 남긴다.
 * - 누른 곳이 막힌 칸(집 · 나무 · 물)이면 그 둘레에서 가장 가까운 걸을 수 있는 자리로 간다.
 * - 지금 선 자리가 막힌 칸이면(그림 안에 끼었을 때) 가장 가까운 빈칸으로 먼저 빠져나온다.
 * - 길이 없으면 null: 부르는 쪽은 예전처럼 곧장 걷는다.
 */
export type Pt = { x: number; y: number };
export type Box = { left: number; top: number; right: number; bottom: number };

export const PATH_CELL = 16;
/** 한 번에 보는 칸 수 한도(가장 큰 맵 5600×3600도 16px 칸이면 8만 칸이 안 된다) */
const MAX_OPEN = 120000;
const EDGE = 4;

const key = (c: number, r: number, cols: number) => r * cols + c;

/** p에서 가장 가까운 걸을 수 있는 자리(칸 가운데). 반경 안에 없으면 null */
export function nearestFree(p: Pt, ok: (p: Pt) => boolean, area: Box, radius = 400): Pt | null {
  if (ok(p)) return p;
  for (let d = PATH_CELL / 2; d <= radius; d += PATH_CELL / 2) {
    let best: Pt | null = null, bestD = Infinity;
    const n = Math.max(8, Math.round((2 * Math.PI * d) / (PATH_CELL / 2)));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const q = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d };
      if (q.x < area.left || q.x > area.right || q.y < area.top || q.y > area.bottom || !ok(q)) continue;
      // 같은 둘레면 아래(문 앞 쪽)를 조금 더 좋아한다: 집을 누르면 문 앞에 선다
      const dd = Math.hypot(q.x - p.x, q.y - p.y) - (q.y > p.y ? 0.5 : 0);
      if (dd < bestD) { bestD = dd; best = q; }
    }
    if (best) return best;
  }
  return null;
}

/** a에서 b까지 곧게 걸어도 막히지 않는가(4px마다 본다: 모서리를 살짝 깎는 길도 잡는다) */
export function clearLine(a: Pt, b: Pt, ok: (p: Pt) => boolean): boolean {
  const len = Math.hypot(b.x - a.x, b.y - a.y), steps = Math.max(1, Math.ceil(len / 4));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!ok({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })) return false;
  }
  return true;
}

/**
 * from에서 to까지 걸을 점들(from은 빼고, 마지막은 실제로 닿을 자리). 곧게 갈 수 있으면 [끝] 하나.
 * 길이 없으면 null.
 */
export function findPath(from: Pt, to: Pt, ok: (p: Pt) => boolean, area: Box): Pt[] | null {
  const start = nearestFree(from, ok, area, 240);
  const end = nearestFree(to, ok, area);
  if (!start || !end) return null;
  const lead: Pt[] = start === from ? [] : [start];
  if (clearLine(start, end, ok)) return [...lead, end];

  const cols = Math.ceil((area.right - area.left) / PATH_CELL) + 1;
  const rows = Math.ceil((area.bottom - area.top) / PATH_CELL) + 1;
  const cellOf = (p: Pt) => [Math.max(0, Math.min(cols - 1, Math.round((p.x - area.left) / PATH_CELL))), Math.max(0, Math.min(rows - 1, Math.round((p.y - area.top) / PATH_CELL)))] as const;
  const centre = (c: number, r: number): Pt => ({ x: area.left + c * PATH_CELL, y: area.top + r * PATH_CELL });
  // 길은 막힌 곳 가장자리에서 조금(EDGE) 떨어져 지나간다: 가장자리에 딱 붙은 길은 걸음이 조금만 비껴도 걸려 멈춘다
  const safe = (p: Pt) => ok(p) && ok({ x: p.x + EDGE, y: p.y }) && ok({ x: p.x - EDGE, y: p.y }) && ok({ x: p.x, y: p.y + EDGE }) && ok({ x: p.x, y: p.y - EDGE });
  const freeCache = new Map<number, boolean>();
  const free = (c: number, r: number) => {
    const k = key(c, r, cols);
    let v = freeCache.get(k);
    if (v === undefined) { v = safe(centre(c, r)); freeCache.set(k, v); }
    return v;
  };

  const [sc, sr] = cellOf(start), [ec, er] = cellOf(end);
  const sk = key(sc, sr, cols), ek = key(ec, er, cols);
  const g = new Map<number, number>([[sk, 0]]);
  const came = new Map<number, number>();
  const h = (c: number, r: number) => { const dx = Math.abs(c - ec), dy = Math.abs(r - er); return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy); };
  // 작은 이진 힙
  const heap: [number, number][] = [[h(sc, sr), sk]];
  const push = (f: number, k: number) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const closed = new Set<number>();
  let found = false, seen = 0;
  while (heap.length && seen < MAX_OPEN) {
    const [, k] = pop();
    if (closed.has(k)) continue;
    if (k === ek) { found = true; break; }
    closed.add(k); seen++;
    const c = k % cols, r = (k - c) / cols, gk = g.get(k)!;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nc = c + dx, nr = r + dy;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const nk = key(nc, nr, cols);
      if (closed.has(nk) || (nk !== ek && !free(nc, nr))) continue;
      // 대각선은 양옆이 모두 열려 있을 때만(모서리를 깎아 지나가지 않게)
      if (dx && dy && (!free(c + dx, r) || !free(c, r + dy))) continue;
      const ng = gk + (dx && dy ? Math.SQRT2 : 1);
      if (ng < (g.get(nk) ?? Infinity)) { g.set(nk, ng); came.set(nk, k); push(ng + h(nc, nr), nk); }
    }
  }
  if (!found) return null;

  const cells: Pt[] = [];
  for (let k = ek; k !== sk; k = came.get(k)!) { const c = k % cols; cells.push(centre(c, (k - c) / cols)); }
  cells.reverse();
  cells[cells.length - 1] = end;
  // 곧게 보이는 점은 건너뛴다(꺾는 점만 남긴다)
  const out: Pt[] = [];
  let at = start;
  let i = 0;
  while (i < cells.length) {
    let j = cells.length - 1;
    while (j > i && !clearLine(at, cells[j], safe)) j--;
    out.push(cells[j]);
    at = cells[j];
    i = j + 1;
  }
  return [...lead, ...out];
}
