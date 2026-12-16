// 오솔길 진도(PRAC-21) 계산. 화면과 떨어진 순수 함수라 테스트에서 바로 부른다.
// 단원 = 이정표, 푼 문제 = 발자국. 이론 쪽은 넣지 않는다. 코드 문제는 단계(1·2·3)만큼 길이 칠해진다.

/** intro = 그 단원 이론 쪽(아직 안 읽었을 때만 넣는다). 단원에 푼 문제가 없으면 이정표·「지금 여기」가 이론 쪽을 가리킨다 */
export interface TrailUnitIn { name: string; items: { id: string; title: string; href: string; done: number }[]; intro?: { href: string; title: string } } // done 0~1
export interface TrailUnit { name: string; solved: number; total: number; href: string; from: number; to: number }
/** slots = 문제 칸마다 푼 정도(0~1, 목록 순서). 발자국·진한 길은 실제로 푼 칸에만 찍힌다 */
export interface TrailData { solved: number; total: number; fill: number; slots: number[]; units: TrailUnit[]; next: { href: string; title: string; at: number } | null }

export function buildTrail(units: TrailUnitIn[]): TrailData {
  const total = units.reduce((n, u) => n + u.items.length, 0);
  let at = 0, solved = 0, part = 0;
  const slots: number[] = [];
  const out: TrailUnit[] = [];
  let next: TrailData["next"] = null;
  for (const u of units) {
    const s = u.items.filter((x) => x.done >= 1).length;
    const open = u.items.find((x) => x.done < 1);
    // 아직 시작 안 한 단원은 이론 쪽부터(PRAC-28 사용자 「읽기 자료부터 열려야 하는데 퀴즈1부터 열리는거같은데」)
    const intro = s === 0 && u.intro ? u.intro : null;
    if (!next && open) next = intro ? { href: intro.href, title: intro.title, at: total ? (at + 0.5) / total : 0 } : { href: open.href, title: open.title, at: total ? (at + u.items.indexOf(open) + 0.5) / total : 0 };
    for (const x of u.items) slots.push(Math.max(0, Math.min(1, x.done)));
    out.push({ name: u.name, solved: s, total: u.items.length, href: intro?.href ?? (open ?? u.items[0])?.href ?? "", from: total ? at / total : 0, to: total ? (at + u.items.length) / total : 0 });
    at += u.items.length;
    solved += s;
    part += u.items.reduce((n, x) => n + Math.max(0, Math.min(1, x.done)), 0);
  }
  return { solved, total, fill: total ? part / total : 0, slots, units: out, next };
}

export type BankResumeTarget = { kind: "theory"; n: number } | { kind: "problem"; id: string };

/** 과목 입구(이어 풀기)에서 열 곳. 풀 문제 = 마지막으로 연 안 푼 문제 → 안 푼 첫 문제 → 첫 문제.
 *  그 문제의 단원에 아직 푼 문제가 없고 이론 쪽을 안 읽었으면 이론 쪽을 먼저 연다(PRAC-28) */
export function bankResumeTarget(
  items: readonly { id: string; unit: string }[],
  theory: readonly { n: number; unit: string }[],
  isDone: (id: string) => boolean,
  isRead: (n: number) => boolean,
  lastId?: string | null,
): BankResumeTarget | null {
  if (!items.length) return null;
  const id = (lastId && items.some((x) => x.id === lastId) && !isDone(lastId) ? lastId : null) ?? items.find((x) => !isDone(x.id))?.id ?? items[0].id;
  const unit = items.find((x) => x.id === id)!.unit;
  const t = theory.find((x) => x.unit === unit);
  const started = items.some((x) => x.unit === unit && isDone(x.id));
  if (t && !started && !isRead(t.n)) return { kind: "theory", n: t.n };
  return { kind: "problem", id };
}

/** 길 모양: 구불구불한 선 위의 점(t = 0~1). 가로 1000 × 세로 100 좌표 */
export const TRAIL_W = 1000, TRAIL_H = 100;
const X0 = 24, X1 = 950;
export function trailPoint(t: number): { x: number; y: number; angle: number } {
  const x = X0 + t * (X1 - X0);
  const k = Math.PI * 2 * 2.25;
  const y = 50 + 14 * Math.sin(t * k + 0.4);
  const dy = 14 * k * Math.cos(t * k + 0.4) / (X1 - X0);
  return { x, y, angle: (Math.atan(dy) * 180) / Math.PI };
}
export function trailPath(from: number, to: number, steps = 90): string {
  if (to <= from) return "";
  const pts: string[] = [];
  const n = Math.max(2, Math.ceil(steps * (to - from)));
  for (let i = 0; i <= n; i++) {
    const p = trailPoint(from + ((to - from) * i) / n);
    pts.push(`${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  return pts.join(" ");
}

/** 발자국 그림(public/ui/trail/foot.webp, Codex로 만든 왼발, 발가락이 위). 길 좌표계 크기 */
export const FOOT_IMG = { w: 9.5, h: 18 };
/** 그림의 「위(발가락)」가 가는 쪽을 보게 돌리는 각도와 좌우 뒤집기(오른발)
 *  (2026-12-15 사용자 「발자국 모양이 반대인데」 → 발가락이 진행 방향, 뒤꿈치가 뒤) */
export function footPose(s: { angle: number; left: boolean }) {
  return { rotate: s.angle + 90, mirror: !s.left };
}

/** 발자국 자리: 끝까지 푼 문제 칸 가운데에 왼발·오른발을 번갈아 */
export function footprintSpots(slots: number[]) {
  const total = slots.length;
  return slots.flatMap((v, i) => (v >= 1 ? [i] : [])).map((i) => {
    const t = (i + 0.5) / total;
    const p = trailPoint(t);
    // 왼발(짝수 번째)은 가는 쪽 기준 왼쪽 = 화면 위쪽(SVG는 y가 아래로 커진다)
    const side = i % 2 ? 1 : -1;
    const r = (p.angle * Math.PI) / 180;
    return { x: p.x - Math.sin(r) * 5 * side, y: p.y + Math.cos(r) * 5 * side, angle: p.angle, left: side < 0 };
  });
}

/** 진도를 읽는 문장(스크린리더·툴팁) */
export function trailText(name: string, d: TrailData): string {
  const head = `${name} 진도: ${d.total}문제 중 ${d.solved}문제를 풀었어요.`;
  const units = d.units.map((u) => `${u.name} ${u.solved}/${u.total}`).join(", ");
  return d.units.length > 1 ? `${head} 단원별 ${units}.` : head;
}
