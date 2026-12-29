import { randomUUID } from 'node:crypto';
import { authConfig } from '@/lib/auth/config';
import { GALLERY_VIDEO_BUCKET, MAX_VIDEO_BYTES, VIDEO_EXT, galleryVideoUrl, isOwnVideoPath } from '@/lib/gallery/model';
import { BANNED_MESSAGE, isUploadBanned } from '@/lib/gallery/store';
import { createUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

// 결과물 영상 (GAL-12). 서버를 거치면 요청 크기(4.5MB)에 막혀서, 그 파일 하나만 올릴 수 있는 일회용 주소를 내주고 브라우저가 저장소로 바로 올린다.
// 크기 · 형식은 버킷(30MB · mp4/webm), 자기 폴더 · 하루 6개 · 업로드 정지는 Storage 규칙이 막는다. 진짜 영상인지는 글을 올릴 때 서버가 앞부분을 읽어 본다.
function guard(request: Request): Response | null {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  return authConfig() ? null : Response.json({ message: '로그인 서비스를 준비 중입니다.' }, { status: 503 });
}
async function read(request: Request): Promise<Record<string, unknown> | null> {
  const raw = await request.text();
  if (raw.length > 512) return null;
  try { const v = JSON.parse(raw); return v && typeof v === 'object' ? v : null; } catch { return null; }
}

export async function POST(request: Request) {
  const blocked = guard(request);
  if (blocked) return blocked;
  const body = await read(request);
  const ext = typeof body?.type === 'string' && Object.hasOwn(VIDEO_EXT, body.type) ? VIDEO_EXT[body.type] : null;
  if (!body || !ext) return Response.json({ message: 'mp4 · webm 영상만 올릴 수 있어요.' }, { status: 415 });
  if (typeof body.size !== 'number' || !(body.size > 0 && body.size <= MAX_VIDEO_BYTES)) return Response.json({ message: '영상은 30MB까지예요.' }, { status: 413 });
  try {
    const client = await createUserClient();
    const { data } = await client.auth.getUser();
    if (!data.user) return Response.json({ message: '로그인이 필요해요.' }, { status: 401 });
    if (await isUploadBanned(client)) return Response.json({ message: BANNED_MESSAGE }, { status: 403 });
    const path = `${data.user.id}/${randomUUID()}.${ext}`;
    const signed = await client.storage.from(GALLERY_VIDEO_BUCKET).createSignedUploadUrl(path);
    if (signed.error || !signed.data) {
      const limited = /row-level security|policy|unauthorized/i.test(signed.error?.message ?? '');
      return Response.json({ message: limited ? '오늘은 영상을 더 올릴 수 없어요. 내일 다시 시도해주세요.' : '영상을 올릴 준비를 하지 못했어요. 잠시 후 다시 시도해주세요.' }, { status: limited ? 429 : 503 });
    }
    return Response.json({ path, upload: signed.data.signedUrl, url: galleryVideoUrl(process.env.NEXT_PUBLIC_SUPABASE_URL!, path) });
  } catch {
    return Response.json({ message: '영상을 올릴 준비를 하지 못했어요. 잠시 후 다시 시도해주세요.' }, { status: 503 });
  }
}

// 올리기 전에 빼 버린 영상 정리. 자기 폴더 것만
export async function DELETE(request: Request) {
  const blocked = guard(request);
  if (blocked) return blocked;
  const body = await read(request);
  try {
    const client = await createUserClient();
    const { data } = await client.auth.getUser();
    if (!data.user) return Response.json({ message: '로그인이 필요해요.' }, { status: 401 });
    if (!isOwnVideoPath(body?.path, data.user.id)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const { error } = await client.storage.from(GALLERY_VIDEO_BUCKET).remove([body!.path as string]);
    return error ? Response.json({ message: '지우지 못했어요.' }, { status: 503 }) : Response.json({ ok: true });
  } catch {
    return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  }
}
