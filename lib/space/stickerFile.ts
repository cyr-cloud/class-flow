// 친구 스티커 파일 검사(GAME-245): 서버와 브라우저가 함께 쓴다. 올라온 파일이 진짜 webp · png인지, 한 변이 STICKER_SIZE 이하인지 본다.
export const STICKER_SIZE = 256;
export const STICKER_MAX_BYTES = 100 * 1024;

/** 그림의 가로 · 세로(webp · png 머리만 읽는다). 모르는 형식이면 null */
export function webpSize(b: Uint8Array): { w: number; h: number; type: 'image/webp' | 'image/png' } | null {
  const at = (i: number, s: string) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b.length >= 24 && b[0] === 0x89 && at(1, 'PNG') && at(12, 'IHDR')) {
    const w = (b[16] << 24) | (b[17] << 16) | (b[18] << 8) | b[19], h = (b[20] << 24) | (b[21] << 16) | (b[22] << 8) | b[23];
    return w > 0 && h > 0 ? { w, h, type: 'image/png' } : null;
  }
  if (b.length < 30 || !at(0, 'RIFF') || !at(8, 'WEBP')) return null;
  if (at(12, 'VP8X')) return { w: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), h: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)), type: 'image/webp' };
  if (at(12, 'VP8L')) {
    const v = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
    return { w: (v & 0x3fff) + 1, h: ((v >>> 14) & 0x3fff) + 1, type: 'image/webp' };
  }
  if (at(12, 'VP8 ')) return { w: (b[26] | (b[27] << 8)) & 0x3fff, h: (b[28] | (b[29] << 8)) & 0x3fff, type: 'image/webp' };
  return null;
}
