import { randomUUID } from 'node:crypto';
import { checkGame } from '@/lib/auth/game';
import { authConfig } from '@/lib/auth/config';
import { FEEDBACK_BUCKET } from '@/lib/feedback';
import { IMAGE_CONTENT_TYPE, detectImageType } from '@/lib/gallery/model';
import { createUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

// 우편함에 붙인 화면 캡처 (GAME-62). 비공개 보관함에 넣는다. 한 번 더 막는 곳: 버킷(5MB·형식), Storage RLS(자기 폴더·하루 30장).
const MAX = 4 * 1024 * 1024;
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  if (Number(request.headers.get('content-length') ?? 0) > MAX + 64 * 1024) return Response.json({ message: '사진은 장당 4MB까지예요.' }, { status: 413 });
  const me = await checkGame({ readOnly: false });
  if (!me.open || !me.userId) return Response.json({ message: '아직 쓸 수 없어요.' }, { status: 403 });
  try {
    const file = (await request.formData()).get('file');
    if (!(file instanceof Blob) || file.size > MAX) return Response.json({ message: '사진은 장당 4MB까지예요.' }, { status: 413 });
    const bytes = new Uint8Array(await file.arrayBuffer()), ext = detectImageType(bytes);
    if (!ext) return Response.json({ message: 'webp, jpg, png 사진만 넣을 수 있어요.' }, { status: 415 });
    const path = `${me.userId}/${randomUUID()}.${ext}`;
    const { error } = await (await createUserClient()).storage.from(FEEDBACK_BUCKET).upload(path, bytes, { contentType: IMAGE_CONTENT_TYPE[ext], upsert: false });
    if (error) {
      const limited = /row-level security|policy|unauthorized/i.test(error.message);
      return Response.json({ message: limited ? '오늘은 사진을 더 넣을 수 없어요.' : '사진을 넣지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: limited ? 429 : 503 });
    }
    return Response.json({ path });
  } catch {
    return Response.json({ message: '사진을 넣지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: 503 });
  }
}
