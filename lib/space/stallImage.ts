// 입점 그림(GAME-309): 브라우저에서 긴 변을 줄여 webp로 만든다(안 되는 브라우저는 png). 사진 속 위치 정보 같은 숨은 값도 이때 사라진다
import { STALL_ART } from './stallModel';

const canvasOf = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const blobOf = (c: HTMLCanvasElement, type: string) => new Promise<Blob | null>((ok) => c.toBlob(ok, type, 0.9));

export async function stallImage(file: File, logo = false): Promise<Blob> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw Error('PNG, JPG, WEBP 그림만 올릴 수 있어요.');
  if (file.size > 20 * 1024 * 1024) throw Error('그림이 너무 커요. 20MB보다 작은 그림을 골라 주세요.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url;
    await img.decode().catch(() => { throw Error('그림을 열지 못했어요. 다른 파일을 골라 주세요.'); });
    const W = img.naturalWidth, H = img.naturalHeight;
    if (!logo && Math.max(W, H) < STALL_ART.MIN) throw Error(`그림이 작아요. 긴 쪽이 ${STALL_ART.MIN}픽셀보다 큰 그림을 골라 주세요.`);
    let k = Math.min(1, (logo ? STALL_ART.LOGO : STALL_ART.MAX) / Math.max(W, H));
    for (let i = 0; i < 5; i++, k *= 0.8) {
      const c = canvasOf(Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k))), g = c.getContext('2d')!;
      g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      let b = await blobOf(c, 'image/webp');
      if (b?.type !== 'image/webp') b = await blobOf(c, 'image/png');
      if (b && b.size <= STALL_ART.BYTES) return b;
    }
    throw Error('그림을 줄이지 못했어요. 조금 더 단순한 그림을 골라 주세요.');
  } finally { URL.revokeObjectURL(url); }
}
