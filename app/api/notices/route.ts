import { gameApiGuard } from '@/lib/auth/game';
import { authConfig } from '@/lib/auth/config';
import { noticeList, type NoticeRow } from '@/lib/notices/model';
import { createUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

// 헤더 알림 (GAME-32). 캐릭터를 열어 둔 사람만(GAME-46). 내 알림만 DB 함수로 읽는다.
export async function GET(request: Request) {
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  const blocked = await gameApiGuard();
  if (blocked) return blocked;
  const client = await createUserClient();
  // 마을이 가끔 묻는 가벼운 길: 안 읽은 입점 알림만(색인으로 내 줄만 읽는다)
  if (new URL(request.url).searchParams.has('stall')) {
    const { data, error } = await client.from('user_notices').select('key').is('read_at', null).like('key', 'stall-%').limit(10);
    return Response.json({ keys: (data ?? []).map((r) => r.key) }, { status: error ? 503 : 200, headers: { 'Cache-Control': 'private, no-store' } });
  }
  const { data, error } = await client.rpc('my_notices');
  if (error) return Response.json({ message: '알림을 불러오지 못했어요.' }, { status: 503 });
  return Response.json({ notices: noticeList(data as NoticeRow[]) }, { headers: { 'Cache-Control': 'private, no-store' } });
}

// 읽음 표시: { key }
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) {
    return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  }
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  const blocked = await gameApiGuard();
  if (blocked) return blocked;
  const raw = await request.text();
  let key: unknown;
  try { key = raw.length < 200 ? JSON.parse(raw)?.key : null; } catch { key = null; }
  if (typeof key !== 'string') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  const { error } = await (await createUserClient()).rpc('read_notice', { p_key: key });
  return Response.json({ ok: !error }, { status: error ? 503 : 200 });
}
