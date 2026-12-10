/** 움직이는 webp(드래곤 걷기·날갯짓)를 장마다 나눠 가로로 이어 붙인 한 장(띠)으로 바꾼다.
 * 움직이는 webp는 브라우저가 제멋대로 재생해서 그 위에 탄 캐릭터를 장에 맞춰 움직일 수 없다(2026-12-10 「캐릭터는 가만 있고 드래곤만 움직이니까 이상해」).
 * 띠로 바꾸면 CSS가 드래곤 장 넘기기와 캐릭터 위치를 같은 시계로 넘긴다. 새 그림 파일 없이 브라우저에서 만든다 */
export interface Strip { src: string; n: number; ms: number; w: number; h: number }

const u24 = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
const tag = (b: Uint8Array, i: number) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
const u32 = (b: Uint8Array, i: number) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;

function le(n: number, bytes: number): number[] { return Array.from({ length: bytes }, (_, k) => (n >>> (8 * k)) & 0xff); }
function chunk(name: string, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const pad = data.length & 1, out = new Uint8Array(8 + data.length + pad);
  out.set([...name].map((c) => c.charCodeAt(0)), 0); out.set(le(data.length, 4), 4); out.set(data, 8);
  return out;
}

/** 한 장(ANMF 안의 ALPH·VP8/VP8L)을 따로 쓸 수 있는 정지 webp로 감싼다 */
function still(w: number, h: number, inner: Uint8Array, alpha: boolean): Blob {
  const vp8x = new Uint8Array([alpha ? 0x10 : 0, 0, 0, 0, ...le(w - 1, 3), ...le(h - 1, 3)]);
  const body = [chunk("VP8X", vp8x), new Uint8Array(inner)];
  const size = 4 + body.reduce((s, c) => s + c.length, 0);
  return new Blob([new Uint8Array([82, 73, 70, 70, ...le(size, 4), 87, 69, 66, 80]), ...body], { type: "image/webp" });
}

/** webp 바이트 → 장 목록. 움직이지 않는 그림이면 null */
export function webpFrames(b: Uint8Array): { w: number; h: number; frames: { x: number; y: number; w: number; h: number; ms: number; blob: Blob }[] } | null {
  if (b.length < 30 || tag(b, 0) !== "RIFF" || tag(b, 8) !== "WEBP") return null;
  let w = 0, h = 0;
  const frames: { x: number; y: number; w: number; h: number; ms: number; blob: Blob }[] = [];
  for (let i = 12; i + 8 <= b.length;) {
    const t = tag(b, i), n = u32(b, i + 4), d = b.subarray(i + 8, i + 8 + n);
    if (t === "VP8X") { w = u24(d, 4) + 1; h = u24(d, 7) + 1; }
    if (t === "ANMF") {
      const inner = d.subarray(16);
      frames.push({ x: u24(d, 0) * 2, y: u24(d, 3) * 2, w: u24(d, 6) + 1, h: u24(d, 9) + 1, ms: u24(d, 12), blob: still(u24(d, 6) + 1, u24(d, 9) + 1, inner, tag(inner, 0) === "ALPH") });
    }
    i += 8 + n + (n & 1);
  }
  return frames.length > 1 && w && h ? { w, h, frames } : null;
}

const made = new Map<string, Promise<Strip | null>>();

/** 주소의 움직이는 webp를 띠 그림(blob 주소)으로. 못 만들면 null — 그때는 원래 그림을 그대로 쓴다 */
export function webpStrip(url: string): Promise<Strip | null> {
  let p = made.get(url);
  if (!p) {
    p = (async () => {
      try {
        const r = await fetch(url);
        if (!r.ok) return null;
        const parsed = webpFrames(new Uint8Array(await r.arrayBuffer()));
        if (!parsed) return null;
        const { w, h, frames } = parsed, c = document.createElement("canvas");
        c.width = w * frames.length; c.height = h;
        const g = c.getContext("2d");
        if (!g) return null;
        const bitmaps = await Promise.all(frames.map((f) => createImageBitmap(f.blob)));
        bitmaps.forEach((bm, k) => g.drawImage(bm, k * w + frames[k].x, frames[k].y));
        const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/webp", 0.92));
        if (!blob) return null;
        return { src: URL.createObjectURL(blob), n: frames.length, ms: frames.reduce((s, f) => s + f.ms, 0), w, h };
      } catch {
        return null;
      }
    })();
    made.set(url, p);
  }
  return p;
}
