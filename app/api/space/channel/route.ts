import { randomUUID } from 'node:crypto';
import { checkGame } from '@/lib/auth/game';
import { authConfig } from '@/lib/auth/config';
import { IMAGE_CONTENT_TYPE, detectImageType } from '@/lib/gallery/model';
import { createUserClient } from '@/lib/supabase/server';
import { CHANNEL_BUCKET, CHANNEL_NAME_MAX, CHANNEL_PHOTO_MAX } from '@/lib/space/channel';
import { lookupChannels, readChannel, removeChannelFile, reportChannel, setChannel, setChannelHidden, subscribeChannel } from '@/lib/space/channelStore';
import { isPhotoReason } from '@/lib/space/photos';

export const dynamic = 'force-dynamic';

// 크리에이터 스튜디오 「내 채널」(GAME-236 · 238, 2026-12-19).
// JSON: { do: 'state' } 내 채널 · { do: 'name', name, clearPhoto? } 이름만(사진 빼기) · { do: 'subscribe', key } 구독/취소
//   · { do: 'report', key, reason } · { do: 'hide' | 'show', key } 관리자 · { do: 'lookup', nickname } 마을 프로필 카드
// multipart(file, name, agree): 채널 사진 올리고 이름도 같이 바꾸기. 「내가 찍었거나 써도 되는 사진」 확인(agree)이 있어야 DB가 받는다
const headers = { 'Cache-Control': 'private, no-store' };
const bad = () => Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
const okKey = (k: unknown): k is string => typeof k === 'string' && /^[0-9a-f]{12}$/.test(k);

async function state(note?: string): Promise<Response> {
  const r = await readChannel();
  return r.channel ? Response.json({ channel: r.channel, note }, { headers }) : Response.json({ message: r.error }, { status: r.closed ? 403 : 503 });
}

async function act(body: Record<string, unknown>, admin: boolean): Promise<Response> {
  if (body.do === 'state') return state();
  if (body.do === 'lookup') {
    if (typeof body.nickname !== 'string' || body.nickname.length < 1 || body.nickname.length > 40) return bad();
    return Response.json({ channels: await lookupChannels(body.nickname) }, { headers });
  }
  if (body.do === 'name') {
    if (typeof body.name !== 'string' || body.name.length > CHANNEL_NAME_MAX + 5) return bad();
    const err = await setChannel(body.name, body.clearPhoto === true ? '' : null, false);
    return err ? Response.json({ message: err }, { status: 409 }) : state('채널을 바꿨어요.');
  }
  if (!okKey(body.key)) return bad();
  if (body.do === 'subscribe') {
    const r = await subscribeChannel(body.key);
    if (r.error) return Response.json({ message: r.error }, { status: 409 });
    return body.from === 'card' ? Response.json({ result: r.result, channels: typeof body.nickname === 'string' ? await lookupChannels(body.nickname) : [] }, { headers }) : state(r.result === 'subscribed' ? '구독했어요.' : '구독을 취소했어요.');
  }
  if (body.do === 'report') {
    if (!isPhotoReason(body.reason)) return Response.json({ message: '신고 이유를 골라 주세요.' }, { status: 400 });
    const r = await reportChannel(body.key, body.reason);
    if (r.error) return Response.json({ message: r.error }, { status: 409 });
    return state(r.result === 'already' ? '이미 신고했어요.' : '신고했어요. 관리자가 확인해요.');
  }
  if (body.do === 'hide' || body.do === 'show') {
    if (!admin) return Response.json({ message: '관리자만 할 수 있어요.' }, { status: 403 });
    if (!(await setChannelHidden(body.key, body.do === 'hide'))) return Response.json({ message: '바꾸지 못했어요.' }, { status: 409 });
    return state(body.do === 'hide' ? '숨겼어요.' : '다시 보이게 했어요.');
  }
  return bad();
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  if (Number(request.headers.get('content-length') ?? 0) > CHANNEL_PHOTO_MAX + 64 * 1024) return Response.json({ message: '사진이 너무 커요.' }, { status: 413 });
  const me = await checkGame({ readOnly: false });
  if (!me.open || !me.userId) return Response.json({ message: '아직 쓸 수 없어요.' }, { status: 403 });
  if ((request.headers.get('content-type') ?? '').includes('application/json')) {
    const body = await request.json().catch(() => null);
    return body && typeof body === 'object' ? act(body as Record<string, unknown>, me.access === 'admin') : bad();
  }
  try {
    const form = await request.formData();
    const file = form.get('file'), name = form.get('name') ?? '', agree = form.get('agree') === 'yes';
    if (!(file instanceof Blob) || file.size > CHANNEL_PHOTO_MAX) return Response.json({ message: '사진이 너무 커요.' }, { status: 413 });
    if (typeof name !== 'string' || name.length > CHANNEL_NAME_MAX + 5) return bad();
    if (!agree) return Response.json({ message: '내가 찍었거나 써도 되는 사진인지 확인해 주세요.' }, { status: 400 });
    const bytes = new Uint8Array(await file.arrayBuffer()), ext = detectImageType(bytes);
    if (!ext) return Response.json({ message: 'webp·jpg·png 사진만 올릴 수 있어요.' }, { status: 415 });
    const path = `${me.userId}/${randomUUID()}.${ext}`;
    const { error } = await (await createUserClient()).storage.from(CHANNEL_BUCKET).upload(path, bytes, { contentType: IMAGE_CONTENT_TYPE[ext], upsert: false });
    if (error) {
      const limited = /row-level security|policy|unauthorized/i.test(error.message);
      return Response.json({ message: limited ? '지금은 사진을 올릴 수 없어요.' : '사진을 올리지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: limited ? 429 : 503 });
    }
    const err = await setChannel(name, path, agree);
    if (err) { await removeChannelFile(path); return Response.json({ message: err }, { status: 409 }); }
    return state('채널을 바꿨어요.');
  } catch {
    return Response.json({ message: '사진을 올리지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: 503 });
  }
}
