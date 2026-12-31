import { randomUUID } from 'node:crypto';
import { checkGame } from '@/lib/auth/game';
import { authConfig } from '@/lib/auth/config';
import { IMAGE_CONTENT_TYPE, detectImageType } from '@/lib/gallery/model';
import { createUserClient } from '@/lib/supabase/server';
import { AI_CAPTION_MAX, AI_GALLERY_BUCKET, AI_IMAGE_MAX } from '@/lib/space/aiGallery';
import { addAiComment, addAiEntry, aiComments, deleteAiEntry, readAiGallery, removeAiComment, removeAiFile, reportAiComment, reportAiEntry, setAiEntry, voteAiEntry } from '@/lib/space/aiGalleryStore';
import { COMMENT_MAX } from '@/lib/space/guestbook';
import { isPhotoReason } from '@/lib/space/photos';

export const dynamic = 'force-dynamic';

// AI 갤러리 출품(GAME-233). 비공개 보관함(자기 폴더 · 5MB)에 넣고 이번 주 작품으로 적는다(한 사람 한 장, 월~금).
// 「내 얼굴이거나 얼굴이 없는 그림」 확인(agree)을 받아야 DB가 받아 준다.
// JSON으로 부르면 보기 · 투표 · 신고 · 지우기: { do: 'state' | 'vote' | 'report' | 'delete' | 'hide' | 'show', id?, reason? } → 바뀐 갤러리를 돌려준다
const headers = { 'Cache-Control': 'private, no-store' };
// 댓글(GAL-14): { do: 'comments', id } · { do: 'comment', id, body } · { do: 'uncomment', id, comment } · { do: 'reportcomment', id, comment, reason } → 그 작품의 댓글
async function talk(body: Record<string, unknown>, userId: string): Promise<Response> {
  const { id, comment } = body, bad = Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  if (!Number.isSafeInteger(id)) return bad;
  let r: { error?: string } = {};
  if (body.do === 'comment') {
    if (typeof body.body !== 'string' || !body.body.trim() || body.body.trim().length > COMMENT_MAX) return Response.json({ message: `댓글은 1~${COMMENT_MAX}자로 적어 주세요.` }, { status: 400 });
    r = await addAiComment(id as number, userId, body.body);
  } else if (body.do !== 'comments') {
    if (typeof comment !== 'string' || !/^[0-9a-f-]{1,36}$/.test(comment)) return bad;
    if (body.do === 'reportcomment' && !isPhotoReason(body.reason)) return Response.json({ message: '신고 이유를 골라 주세요.' }, { status: 400 });
    r = body.do === 'uncomment' ? await removeAiComment(id as number, comment) : await reportAiComment(id as number, comment, body.reason as string);
  }
  if (r.error) return Response.json({ message: r.error }, { status: 409 });
  const out = await aiComments(id as number);
  return out.comments ? Response.json({ comments: out.comments }, { headers }) : Response.json({ message: out.error }, { status: 409 });
}

async function act(body: Record<string, unknown>, admin: boolean): Promise<Response> {
  const id = body.id;
  if (body.do !== 'state' && !Number.isSafeInteger(id)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  let note: string | undefined;
  if (body.do === 'vote') {
    const r = await voteAiEntry(id as number);
    if (r.error) return Response.json({ message: r.error }, { status: 409 });
    note = r.result;
  } else if (body.do === 'report') {
    if (!isPhotoReason(body.reason)) return Response.json({ message: '신고 이유를 골라 주세요.' }, { status: 400 });
    const r = await reportAiEntry(id as number, body.reason);
    if (r.error) return Response.json({ message: r.error }, { status: 409 });
    note = r.result;
  } else if (body.do === 'delete') {
    if (!(await deleteAiEntry(id as number))) return Response.json({ message: '지우지 못했어요.' }, { status: 409 });
  } else if (body.do === 'hide' || body.do === 'show') {
    if (!admin) return Response.json({ message: '관리자만 할 수 있어요.' }, { status: 403 });
    if (!(await setAiEntry(id as number, body.do === 'hide' ? 'hidden' : 'visible'))) return Response.json({ message: '바꾸지 못했어요.' }, { status: 409 });
  } else if (body.do !== 'state') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  const gallery = await readAiGallery();
  return gallery ? Response.json({ gallery, note }, { headers }) : Response.json({ message: '갤러리를 불러오지 못했어요.' }, { status: 503 });
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  if (Number(request.headers.get('content-length') ?? 0) > AI_IMAGE_MAX + 64 * 1024) return Response.json({ message: '그림이 너무 커요.' }, { status: 413 });
  const me = await checkGame({ readOnly: false });
  if (!me.open || !me.userId) return Response.json({ message: '아직 쓸 수 없어요.' }, { status: 403 });
  if ((request.headers.get('content-type') ?? '').includes('application/json')) {
    const body = await request.json().catch(() => null);
    if (body && ['comments', 'comment', 'uncomment', 'reportcomment'].includes((body as { do?: string }).do ?? '')) return talk(body as Record<string, unknown>, me.userId);
    return body && typeof body === 'object' ? act(body as Record<string, unknown>, me.access === 'admin') : Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  }
  try {
    const form = await request.formData();
    const file = form.get('file'), caption = form.get('caption') ?? '', agree = form.get('agree') === 'yes';
    if (!(file instanceof Blob) || file.size > AI_IMAGE_MAX) return Response.json({ message: '그림이 너무 커요.' }, { status: 413 });
    if (typeof caption !== 'string' || caption.length > AI_CAPTION_MAX) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    if (!agree) return Response.json({ message: '내 얼굴이거나 얼굴이 없는 그림인지 확인해 주세요.' }, { status: 400 });
    const bytes = new Uint8Array(await file.arrayBuffer()), ext = detectImageType(bytes);
    if (!ext) return Response.json({ message: 'webp, jpg, png 그림만 올릴 수 있어요.' }, { status: 415 });
    const path = `${me.userId}/${randomUUID()}.${ext}`;
    const { error } = await (await createUserClient()).storage.from(AI_GALLERY_BUCKET).upload(path, bytes, { contentType: IMAGE_CONTENT_TYPE[ext], upsert: false });
    if (error) {
      const limited = /row-level security|policy|unauthorized/i.test(error.message);
      return Response.json({ message: limited ? '지금은 그림을 올릴 수 없어요.' : '그림을 올리지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: limited ? 429 : 503 });
    }
    const err = await addAiEntry(path, caption, agree);
    if (err) { await removeAiFile(path); return Response.json({ message: err }, { status: 409 }); }
    return Response.json({ ok: true }, { headers });
  } catch {
    return Response.json({ message: '그림을 올리지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: 503 });
  }
}
