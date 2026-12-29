import { randomUUID } from 'node:crypto';
import { checkGame } from '@/lib/auth/game';
import { authConfig } from '@/lib/auth/config';
import { IMAGE_CONTENT_TYPE, detectImageType } from '@/lib/gallery/model';
import { createUserClient } from '@/lib/supabase/server';
import { CAPTION_MAX, PHOTO_BUCKET, PHOTO_MAX, isPhotoPlace } from '@/lib/space/photos';
import { addPhoto, removeFile } from '@/lib/space/photoStore';

export const dynamic = 'force-dynamic';

// 마을 사진 갤러리에 올리기 (GAME-93). 비공개 보관함(자기 폴더·하루 20장 · 5MB)에 넣고 목록에 적는다(하루 10장).
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  if (Number(request.headers.get('content-length') ?? 0) > PHOTO_MAX + 64 * 1024) return Response.json({ message: '사진이 너무 커요.' }, { status: 413 });
  const me = await checkGame({ readOnly: false });
  if (!me.open || !me.userId) return Response.json({ message: '아직 쓸 수 없어요.' }, { status: 403 });
  try {
    const form = await request.formData();
    const file = form.get('file'), caption = form.get('caption') ?? '', place = form.get('place') ?? 'village';
    if (!(file instanceof Blob) || file.size > PHOTO_MAX) return Response.json({ message: '사진이 너무 커요.' }, { status: 413 });
    if (typeof caption !== 'string' || caption.length > CAPTION_MAX || !isPhotoPlace(place)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const bytes = new Uint8Array(await file.arrayBuffer()), ext = detectImageType(bytes);
    if (!ext) return Response.json({ message: 'webp, jpg, png 사진만 올릴 수 있어요.' }, { status: 415 });
    const path = `${me.userId}/${randomUUID()}.${ext}`;
    const { error } = await (await createUserClient()).storage.from(PHOTO_BUCKET).upload(path, bytes, { contentType: IMAGE_CONTENT_TYPE[ext], upsert: false });
    if (error) {
      const limited = /row-level security|policy|unauthorized/i.test(error.message);
      return Response.json({ message: limited ? '오늘은 사진을 더 올릴 수 없어요.' : '사진을 올리지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: limited ? 429 : 503 });
    }
    const err = await addPhoto(path, caption, place);
    if (err) { await removeFile(path); return Response.json({ message: err }, { status: 409 }); }
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return Response.json({ message: '사진을 올리지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: 503 });
  }
}
