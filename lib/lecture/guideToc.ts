// 실습 가이드 장 목차(CLS-74) — 교안(iframe)이 보낸 목차를 학생 화면 오른쪽 열 카드가 그린다.
// 2026-12-10 사용자 「목차가 저 참여랭킹 밑에 다른 모달이랑 같은 방식으로 붙으면 안돼?」 「하얀 부분에 넣지말고」
//   교안 → 화면: cf-toc { slide, items, on }  (WebDeckFrame이 받아 여기에 둔다)
//   화면 → 교안: cf-toc-go { go }            (카드에서 누르면 WebDeckFrame이 교안에 보낸다)
//   화면 → 교안: cf-toc-host                 (카드가 떠 있으니 교안 안 목차 카드는 숨겨라)

export interface GuideTocItem {
  /** 교안 안 자리 id (data-go) */
  go: string;
  /** 보이는 이름 */
  t: string;
  /** 0 = 안내·이어서, 1 = Step, 2 = Step 아래 절 */
  lv: 0 | 1 | 2;
  /** Step 끝낸 사람 수 표시(예: "3명") */
  n?: string;
  /** 막힌 사람 수 표시(예: "🙋1") */
  h?: string;
}

export interface GuideToc {
  slide: number;
  items: GuideTocItem[];
  /** 지금 보는 자리 id */
  on: string | null;
}

let toc: GuideToc | null = null;
let hosts = 0;
const listeners = new Set<() => void>();
const goers = new Set<(go: string) => void>();
const emit = () => listeners.forEach((l) => l());

export const guideToc = {
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  snapshot: (): GuideToc | null => toc,
  serverSnapshot: (): GuideToc | null => null,
  set(next: GuideToc | null) {
    if (JSON.stringify(next) === JSON.stringify(toc)) return;
    toc = next;
    emit();
  },
  /** 목차 카드가 화면에 있는지 — 있으면 교안 안 목차는 숨긴다 */
  get hosted() { return hosts > 0; },
  host() { hosts += 1; emit(); return () => { hosts -= 1; emit(); }; },
  /** 카드에서 누른 자리로 교안을 옮긴다 */
  go(id: string) { goers.forEach((g) => g(id)); },
  onGo(g: (go: string) => void) { goers.add(g); return () => { goers.delete(g); }; },
};

/** 교안이 보낸 메시지를 믿을 만한 모양으로만 받는다 */
export function cleanGuideToc(raw: unknown): GuideToc | null {
  const r = raw as { slide?: unknown; items?: unknown; on?: unknown } | null;
  if (!r || !Number.isInteger(r.slide) || !Array.isArray(r.items) || !r.items.length) return null;
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : undefined);
  const items = r.items.slice(0, 80).flatMap((x): GuideTocItem[] => {
    const i = x as Record<string, unknown>;
    const go = str(i.go, 80);
    const t = str(i.t, 200);
    if (!go || !/^[A-Za-z0-9_-]+$/.test(go) || !t) return [];
    const lv = i.lv === 1 || i.lv === 2 ? i.lv : 0;
    return [{ go, t, lv, ...(str(i.n, 12) ? { n: str(i.n, 12) } : {}), ...(str(i.h, 12) ? { h: str(i.h, 12) } : {}) }];
  });
  if (!items.length) return null;
  const on = typeof r.on === "string" && items.some((i) => i.go === r.on) ? r.on : null;
  return { slide: r.slide as number, items, on };
}
