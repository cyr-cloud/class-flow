import 'server-only';
import { MAX_VIDEO_BYTES, galleryVideoUrl, isVideoHead } from './model';

// 올라간 파일이 정말 영상인지 앞부분만 읽어 확인한다(GAL-12). 이름 · 브라우저가 알려 준 형식은 믿지 않는다.
export async function isRealVideo(path: string): Promise<boolean> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return false;
  try {
    const res = await fetch(galleryVideoUrl(base, path), { headers: { Range: 'bytes=0-15' }, cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!res.ok || !res.body) return false;
    const total = Number(res.headers.get('content-range')?.split('/')[1] ?? res.headers.get('content-length') ?? 0);
    const reader = res.body.getReader(), { value } = await reader.read();
    await reader.cancel().catch(() => {});
    return !!value && total > 0 && total <= MAX_VIDEO_BYTES && isVideoHead(value, path.endsWith('.webm') ? 'webm' : 'mp4');
  } catch { return false; }
}
