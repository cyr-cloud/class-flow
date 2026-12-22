// 친구 스티커 그림 만들기(GAME-245).
// 브라우저 전용: 그림판 선 · 올린 사진을 배경 없는 작은 그림으로 만든다(배경 자동 투명 · 빈 테두리 자르기 · 256칸 이하로 줄이기).
//   webp로 못 만드는 브라우저(예전 사파리)는 png로 보낸다. 이름은 늘 u<번호>.webp — <img>는 내용을 보고 그린다.
import { DOODLE_COLORS, DOODLE_WIDTHS, type Stroke } from '@/components/space/Doodle';

import { STICKER_MAX_BYTES, STICKER_SIZE } from './stickerFile';

const canvasOf = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/** 보이는 칸(불투명도 > 16)만 남기고 자른 뒤 STICKER_SIZE 안으로 줄인다. 다 투명하면 null */
function trimAndFit(src: HTMLCanvasElement, limit = STICKER_SIZE): HTMLCanvasElement | null {
  const { width: W, height: H } = src;
  const px = src.getContext('2d')!.getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04) + 2;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.min(1, limit / Math.max(w, h));
  const out = canvasOf(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  const g = out.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, x0, y0, w, h, 0, 0, out.width, out.height);
  return out;
}

const blobOf = (c: HTMLCanvasElement, type: string) => new Promise<Blob | null>((ok) => c.toBlob(ok, type, 0.9));

/** 캔버스를 올릴 파일로: webp(안 되면 png), 100KB가 넘으면 조금씩 줄여 다시 */
async function encode(c: HTMLCanvasElement): Promise<Blob> {
  let cur = c;
  for (let i = 0; i < 4; i++) {
    let b = await blobOf(cur, 'image/webp');
    if (!b || b.type !== 'image/webp') b = await blobOf(cur, 'image/png');
    if (b && b.size <= STICKER_MAX_BYTES) return b;
    const next = canvasOf(Math.max(1, Math.round(cur.width * 0.8)), Math.max(1, Math.round(cur.height * 0.8)));
    next.getContext('2d')!.drawImage(cur, 0, 0, next.width, next.height);
    cur = next;
  }
  throw Error('그림이 너무 복잡해요. 조금 더 간단하게 그려 주세요.');
}

/** 그림판(0~1000 칸) 선을 스티커 파일로 */
export async function strokesToSticker(strokes: readonly Stroke[]): Promise<Blob> {
  const N = 512, k = N / 1000, c = canvasOf(N, N), g = c.getContext('2d')!;
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of strokes) {
    g.strokeStyle = DOODLE_COLORS[s.c] ?? '#262626';
    g.lineWidth = (DOODLE_WIDTHS[s.w] ?? 9) * k;
    g.beginPath();
    g.moveTo(s.p[0] * k, s.p[1] * k);
    if (s.p.length === 2) g.lineTo(s.p[0] * k + 0.1, s.p[1] * k);
    for (let i = 2; i < s.p.length; i += 2) g.lineTo(s.p[i] * k, s.p[i + 1] * k);
    g.stroke();
  }
  const fit = trimAndFit(c);
  if (!fit) throw Error('먼저 그림을 그려 주세요.');
  return encode(fit);
}

/**
 * 올린 그림을 스티커 파일로. 이미 투명한 곳이 있으면 그대로 두고, 아니면 테두리와 이어진 배경색(네 귀퉁이 색과 비슷한 칸)을 지운다.
 * 큰 사진은 먼저 한 변 768칸으로 줄여서 계산한다.
 */
export async function fileToSticker(file: File): Promise<Blob> {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw Error('png · jpg · webp 그림만 올릴 수 있어요.');
  if (file.size > 8 * 1024 * 1024) throw Error('그림 파일이 너무 커요(8MB까지).');
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) throw Error('그림을 열지 못했어요. 다른 파일로 해 주세요.');
  const k = Math.min(1, 768 / Math.max(bmp.width, bmp.height));
  const W = Math.max(1, Math.round(bmp.width * k)), H = Math.max(1, Math.round(bmp.height * k));
  const c = canvasOf(W, H), g = c.getContext('2d')!;
  g.drawImage(bmp, 0, 0, W, H);
  bmp.close();
  const img = g.getImageData(0, 0, W, H), px = img.data;
  const edge: number[] = [];
  for (let x = 0; x < W; x++) edge.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) edge.push(y * W, y * W + W - 1);
  const clear = edge.filter((i) => px[i * 4 + 3] < 250).length;
  if (clear < edge.length * 0.3) {
    // 배경 지우기: 네 귀퉁이 색 중 가장 가까운 것과 차이가 작고, 테두리와 이어진 칸만
    const corners = [0, W - 1, (H - 1) * W, H * W - 1].map((i) => [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]);
    const near = (i: number) => corners.some(([r, gg, b]) => Math.abs(px[i * 4] - r) + Math.abs(px[i * 4 + 1] - gg) + Math.abs(px[i * 4 + 2] - b) < 60);
    const seen = new Uint8Array(W * H), stack = edge.filter(near);
    for (const i of stack) seen[i] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      px[i * 4 + 3] = 0;
      const x = i % W, y = (i - x) / W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
        if (j >= 0 && !seen[j] && near(j)) { seen[j] = 1; stack.push(j); }
      }
    }
    g.putImageData(img, 0, 0);
  }
  const fit = trimAndFit(c);
  if (!fit) throw Error('그림에서 보이는 부분을 찾지 못했어요. 다른 파일로 해 주세요.');
  return encode(fit);
}
