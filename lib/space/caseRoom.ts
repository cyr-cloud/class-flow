// 사건 현장(방탈출 GAME-270, 2026-12-24 사용자 「실제 저 사건에 연관된 가게 내부에 들어가서 조사하고」 「공간 소품 최대한 활용해줘」).
// 방 하나 = 그림 한 장 + 걷는 바닥 · 막힌 곳 · 앞을 가리는 가구 · 조사할 자리. 좌표는 모두 그림의 픽셀.
// 이야기와 정답은 여기 두지 않는다(서버가 보낸다). 다른 사건도 자료만 바꿔 같은 부품을 쓴다.
export interface Pt { x: number; y: number }
export type Poly = [number, number][];
export type Box = [x: number, y: number, w: number, h: number];
/** 크게 본 그림 안에서 짚을 수 있는 소품 */
export interface CaseThing { id: string; name: string; box: Box }
/** 앞에 서서 E를 누르면 크게 열리는 자리 */
export interface CaseStation { id: string; name: string; at: Pt; crop: Box; things: CaseThing[] }
export interface CaseRoomMap {
  id: string; name: string; img: string; width: number; height: number;
  floor: Poly; blocks: Box[];
  /** 캐릭터 앞을 가리는 가구: 같은 그림을 이 모양대로 오려 위에 얹는다. base 보다 위쪽(뒤)에 서면 가려진다 */
  fronts: { shape: Poly; base: number }[];
  stations: CaseStation[]; start: Pt; exits: { id: string; name: string; at: Pt }[];
  /** 어두운 방: 손전등 둘레만 보인다 */
  dark?: boolean;
}

export function inPoly(p: Pt, poly: Poly): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
export const canStand = (room: CaseRoomMap, p: Pt) => inPoly(p, room.floor) && !room.blocks.some(([x, y, w, h]) => p.x > x && p.x < x + w && p.y > y && p.y < y + h);
/** 한 걸음. 막히면 가로 · 세로 중 갈 수 있는 쪽으로 미끄러진다 */
export function caseStep(room: CaseRoomMap, p: Pt, dx: number, dy: number): Pt {
  for (const n of [{ x: p.x + dx, y: p.y + dy }, { x: p.x + dx, y: p.y }, { x: p.x, y: p.y + dy }]) if (canStand(room, n)) return n;
  return p;
}
/** 누른 곳까지 가구를 돌아가는 길(2026-12-28). 곧장만 걸으면 손가락으로 하는 사람은 긴 의자 같은 가구에 막혔다. 갈 수 없는 곳이면 가장 가까운 자리까지 */
export function casePath(room: CaseRoomMap, from: Pt, to: Pt): Pt[] {
  const G = 14, W = Math.ceil(room.width / G) + 1, at = (k: number): Pt => ({ x: (k % W) * G, y: Math.floor(k / W) * G }), clear = (a: Pt, b: Pt) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 5); for (let i = 1; i <= n; i++) { const x = a.x + ((b.x - a.x) * i) / n, y = a.y + ((b.y - a.y) * i) / n, end = Math.min(i, n - i) * 5 < 16; if (!canStand(room, { x, y }) || (!end && [[8, 0], [-8, 0], [0, 8], [0, -8]].some(([p, q]) => !canStand(room, { x: x + p, y: y + q })))) return false; } return true; };
  /** 모서리에 걸리지 않게 둘레 8px 도 설 수 있는 칸으로만 간다 */
  const roomy = (p: Pt) => [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]].every(([x, y]) => canStand(room, { x: p.x + x, y: p.y + y }));
  if (clear(from, to)) return [to];
  const prev = new Map<number, number>(), q: number[] = [], cx = Math.round(from.x / G), cy = Math.round(from.y / G);
  for (let r = 0; r <= 2 && !q.length; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const k = (cy + y) * W + cx + x; if (!prev.has(k) && canStand(room, at(k)) && clear(from, at(k))) { prev.set(k, -1); q.push(k); } }
  const far = (k: number) => Math.hypot(at(k).x - to.x, at(k).y - to.y);
  let best = q[0];
  for (let i = 0; i < q.length; i++) {
    const k = q[i]; if (far(k) < far(best)) best = k;
    for (const n of [k + 1, k - 1, k + W, k - W]) if (!prev.has(n) && roomy(at(n)) && clear(at(k), at(n))) { prev.set(n, k); q.push(n); }
  }
  if (best === undefined) return [];
  const all: Pt[] = canStand(room, to) && clear(at(best), to) ? [to] : [];
  for (let k = best; k >= 0; k = prev.get(k)!) all.unshift(at(k));
  // 곧게 갈 수 있는 데까지 건너뛴다
  const out: Pt[] = []; let p = from, i = 0;
  while (i < all.length) { let j = all.length - 1; while (j > i && !clear(p, all[j])) j--; p = all[j]; out.push(p); i = j + 1; }
  return out;
}
/** 화면을 누른 곳이 뜻하는 자리: 나가는 문 · 조사할 자리 근처나 벽에 걸린 물건을 누르면 그 앞으로 간다 */
export function tapGoal(room: CaseRoomMap, p: Pt): Pt {
  const exit = near(room.exits, p, 80), st = near(room.stations, p, 60);
  if (exit) return exit.at;
  if (st) return st.at;
  if (canStand(room, p)) return p;
  const on = room.stations.filter((s) => s.things.some(({ box: [x, y, w, h] }) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h));
  return near(on, p, 9999)?.at ?? p;
}
const near = <T extends { at: Pt }>(list: T[], p: Pt, r: number): T | null => {
  let best: T | null = null, d = r;
  for (const s of list) { const n = Math.hypot(s.at.x - p.x, s.at.y - p.y); if (n < d) { d = n; best = s; } }
  return best;
};
export const nearStation = (room: CaseRoomMap, p: Pt, r = 78) => near(room.stations, p, r);
export const nearExit = (room: CaseRoomMap, p: Pt, r = 60) => near(room.exits, p, r);
/** 방 자료 점검: 시작 자리 · 조사 자리 · 나가는 곳에 설 수 있고 서로 걸어서 이어지는지. 문제가 없으면 빈 목록 */
export function checkRoom(room: CaseRoomMap): string[] {
  const bad: string[] = [], G = 8, key = (x: number, y: number) => y * 10000 + x;
  if (!canStand(room, room.start)) return [`${room.id}: 시작 자리에 설 수 없음`];
  const sx = Math.round(room.start.x / G), sy = Math.round(room.start.y / G), seen = new Set([key(sx, sy)]), q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.pop()!;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(x + a, y + b); if (!seen.has(k) && canStand(room, { x: (x + a) * G, y: (y + b) * G })) { seen.add(k); q.push([x + a, y + b]); } }
  }
  for (const s of [...room.stations, ...room.exits]) if (!canStand(room, s.at) || !seen.has(key(Math.round(s.at.x / G), Math.round(s.at.y / G)))) bad.push(`${room.id}: ${s.name} 자리에 걸어갈 수 없음`);
  for (const s of room.stations) {
    const [cx, cy, cw, ch] = s.crop;
    if (cx < 0 || cy < 0 || cx + cw > room.width || cy + ch > room.height) bad.push(`${room.id}: ${s.name} 그림이 밖으로 나감`);
    for (const t of s.things) { const [x, y, w, h] = t.box; if (x < cx || y < cy || x + w > cx + cw || y + h > cy + ch) bad.push(`${room.id}: ${t.name} 칸이 ${s.name} 그림 밖`); }
  }
  return bad;
}
