// 얼굴 꾸미기(GAME-244)가 따라갈 두 눈 자리. 서 있는 그림(움직이지 않는다)에서 눈의 흰자 · 반짝임(아주 흰 칸) 두 덩이를 찾는다.
// 앞으로 걷기 · 앉기 · 바닥에 앉기는 서 있는 그림에서 잰 자리를 옮겨 쓴다 — 101명 그림에서 잰 가운데 값(흔들림은 눈 사이의 0.1 안쪽).
// 윙크처럼 눈을 못 찾으면 101명의 평균 자리를 쓴다(2026-12-22 시험: 98명 찾음, 3명 윙크).

export interface Eyes { /** 두 눈 가운데, 그림 폭 대비 0~1 */ cx: number; cy: number; /** 두 눈 사이, 그림 폭 대비 */ d: number; /** 머리 윗선: 두 눈 가운데에서 위로 얼마나 높은지(눈 사이 = 100). ear는 귀가 놓이는 양옆, head는 가운데 */ ear?: number; head?: number }
export type DecoMotion = 'stand' | 'front' | 'sit' | 'floor' | 'back' | 'side';

/** 꼬리처럼 몸에 다는 것의 기준. 캐릭터마다 발 자리와 키가 같아서 눈이 아니라 이 값으로 잰다(GAME-361) */
export const BODY_EYES: Eyes = { cx: 0.5, cy: 0.4, d: 0.22 };
export const EYES_FALLBACK: Eyes = { cx: 0.497, cy: 0.399, d: 0.219 };
/** 서 있는 그림 기준으로 동작 그림에서 눈이 옮겨 간 양(눈 사이 거리 단위)과 크기 비. h는 그림 높이 / 폭 */
export const MOTION_SHIFT: Record<DecoMotion, { dx: number; dy: number; k: number; h: number }> = {
  stand: { dx: 0, dy: 0, k: 1, h: 1 },
  front: { dx: 0.081, dy: 0.366, k: 1.056, h: 384 / 360 },
  // 옆으로 걷기(오른쪽을 본다): 꼬리만 단다(GAME-361)
  side: { dx: 0, dy: 0.366, k: 1.056, h: 384 / 360 },
  sit: { dx: 0, dy: 0.147, k: 1, h: 1 },
  floor: { dx: 0, dy: 0.427, k: 1, h: 1 },
  // 뒷모습은 앞으로 걷기와 머리 자리가 같다(98명: 위 3px, 가운데 0px 차이). 좌우만 뒤집힌다
  back: { dx: 0.081, dy: 0.328, k: 1.056, h: 384 / 360 },
};

export function eyesFor(stand: Eyes, motion: DecoMotion): Eyes {
  const m = MOTION_SHIFT[motion];
  const cx = stand.cx + m.dx * stand.d;
  return { cx: motion === 'back' ? 1 - cx : cx, cy: stand.cy + m.dy * stand.d, d: stand.d * m.k, ear: stand.ear, head: stand.head };
}

/** 머리 윗선(GAME-310, 2026-12-29 사용자 「각 캐릭터에 맞게 좀 기본 위치가 지정됐음 좋겠어, 어떤 캐릭터는 귀가 막 저렇게 떠있어」).
 *  세로줄마다 위에서 처음 만나는 진한 칸을 재서 가운데 값을 쓴다. 삐친 머리카락 · 올림머리 한쪽에 끌려가지 않게 양옆은 낮은 쪽을 따른다 */
export function headTop(px: Uint8ClampedArray, w: number, h: number, e: Eyes): { ear: number; head: number } {
  const unit = (e.d * w) / 100, cx = e.cx * w, cy = e.cy * w;
  const band = (from: number, to: number) => {
    const ys: number[] = [];
    for (let x = Math.max(0, Math.round(cx + from * unit)); x <= Math.min(w - 1, Math.round(cx + to * unit)); x++) for (let y = 0; y < Math.min(h, cy); y++) if (px[(y * w + x) * 4 + 3] > 200) { ys.push((cy - y) / unit); break; }
    ys.sort((a, b) => a - b);
    return ys.length ? ys[ys.length >> 1] : 0;
  };
  return { ear: Math.min(band(-100, -60), band(60, 100)), head: band(-45, 45) };
}

/** RGBA 바이트에서 두 눈을 찾는다(테스트에서도 쓴다). 못 찾으면 null */
export function findEyes(px: Uint8ClampedArray, w: number, h: number): Eyes | null {
  let top = -1;
  for (let y = 0; y < h && top < 0; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 200) { top = y; break; }
  if (top < 0) return null;
  const bottom = Math.floor(top + (h - top) * 0.55);
  const white = new Uint8Array(w * h);
  for (let y = top; y < bottom; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2];
    const lo = Math.min(r, g, b), hi = Math.max(r, g, b);
    if (px[i + 3] > 230 && lo > 228 && hi - lo < 28) white[y * w + x] = 1;
  }
  const blobs: { n: number; x: number; y: number }[] = [];
  const stack: number[] = [];
  for (let s = 0; s < white.length; s++) {
    if (white[s] !== 1) continue;
    white[s] = 2; stack.push(s);
    let n = 0, sx = 0, sy = 0;
    while (stack.length) {
      const p = stack.pop()!, x = p % w, y = (p - x) / w;
      n++; sx += x; sy += y;
      for (const q of [p - 1, p + 1, p - w, p + w]) {
        if (q < 0 || q >= white.length || white[q] !== 1) continue;
        if ((q === p - 1 && x === 0) || (q === p + 1 && x === w - 1)) continue;
        white[q] = 2; stack.push(q);
      }
    }
    if (n >= 4) blobs.push({ n, x: sx / n, y: sy / n });
  }
  const pairs: { score: number; a: typeof blobs[0]; b: typeof blobs[0] }[] = [];
  for (let i = 0; i < blobs.length; i++) for (let j = i + 1; j < blobs.length; j++) {
    const a = blobs[i], b = blobs[j], dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
    if (dx > 0.12 * w && dx < 0.42 * w && dy < 0.05 * h) {
      pairs.push({ score: a.n + b.n - dy * 3, a, b });
    }
  }
  // 흰 머리카락의 반짝임 두 덩이를 눈으로 보지 않게, 위로 머리가 충분히 남은 쌍만 고른다(98번)
  for (const { a, b } of pairs.sort((p, q) => q.score - p.score).slice(0, 12)) {
    const [l, r] = a.x < b.x ? [a, b] : [b, a];
    const eyes: Eyes = { cx: (l.x + r.x) / 2 / w, cy: (l.y + r.y) / 2 / w, d: (r.x - l.x) / w }, top = headTop(px, w, h, eyes);
    if (top.ear >= 55 && top.head >= 90) return { ...eyes, ...top };
  }
  return null;
}

const found = new Map<string, Promise<Eyes | null>>();
/** 그 그림에서 직접 잰 두 눈. 못 찾으면 null(평균 자리로 바꾸지 않는다) — 앉은 그림처럼 옷마다 자세가 다른 그림에 쓴다 */
export function eyesFound(src: string): Promise<Eyes | null> {
  let p = found.get(src);
  if (!p) {
    p = new Promise<Eyes | null>((resolve) => {
      if (typeof document === 'undefined') return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas');
          c.width = w; c.height = h;
          const g = c.getContext('2d', { willReadFrequently: true });
          if (!g) return resolve(null);
          g.drawImage(img, 0, 0);
          resolve(findEyes(g.getImageData(0, 0, w, h).data, w, h));
        } catch { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
    found.set(src, p);
  }
  return p;
}

const cache = new Map<string, Promise<Eyes>>();

/** 그림 주소마다 한 번만 잰다. 그림을 못 읽으면(다른 주소 권한 등) 평균 자리 */
export function eyesOf(src: string): Promise<Eyes> {
  let p = cache.get(src);
  if (!p) {
    p = new Promise<Eyes>((resolve) => {
      if (typeof document === 'undefined') return resolve(EYES_FALLBACK);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas');
          c.width = w; c.height = h;
          const g = c.getContext('2d', { willReadFrequently: true });
          if (!g) return resolve(EYES_FALLBACK);
          g.drawImage(img, 0, 0);
          resolve(findEyes(g.getImageData(0, 0, w, h).data, w, h) ?? EYES_FALLBACK);
        } catch { resolve(EYES_FALLBACK); }
      };
      img.onerror = () => resolve(EYES_FALLBACK);
      img.src = src;
    });
    cache.set(src, p);
  }
  return p;
}
