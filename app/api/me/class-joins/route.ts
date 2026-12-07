import { authConfig } from '@/lib/auth/config';
import { createUserClient } from '@/lib/supabase/server';
import { deleteMyJoin, importMyJoins, listMyJoins, saveMyJoin } from '@/lib/live/classJoins';
import { parseJoined } from '@/lib/live/joined';
import { validId } from '@/lib/live/server';
import { validResponder } from '@/lib/live/pseudonym';

export const dynamic = 'force-dynamic';

// 학생 「내 강의실」 계정 저장 (CLS-43b). 로그인한 사람만, 본인 줄만(DB RLS·함수가 보장).
// save: 수업에 참여할 때 · import: 마이페이지 「이 브라우저 기록 가져오기」 · delete: 「목록에서 지우기」
// 로그인하지 않았으면 401 — 학생 화면은 조용히 넘어간다(참여는 그대로).
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  const expected = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin;
  if (!origin || (origin !== expected && origin !== new URL(request.url).origin)) return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  if (!authConfig()) return Response.json({ message: '로그인 서비스를 준비 중입니다.' }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 64_000) return Response.json({ message: '요청이 너무 큽니다.' }, { status: 413 });
    body = JSON.parse(raw);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
  } catch {
    return Response.json({ message: '입력을 확인해주세요.' }, { status: 400 });
  }

  const client = await createUserClient();
  const { data } = await client.auth.getUser();
  if (!data.user) return Response.json({ message: '로그인하면 내 강의실에 저장돼요.' }, { status: 401 });

  const code = typeof body.code === 'string' ? body.code : '';
  switch (body.action) {
    case 'save': {
      const responderId = typeof body.responderId === 'string' ? body.responderId : '';
      if (!validId(code) || !validResponder(responderId)) return Response.json({ message: '입력을 확인해주세요.' }, { status: 400 });
      const ok = await saveMyJoin(client, {
        code, responderId,
        title: typeof body.title === 'string' ? body.title.slice(0, 120) : '',
        name: typeof body.name === 'string' ? body.name.slice(0, 30) : '',
      });
      return ok ? Response.json({ saved: true }) : Response.json({ message: '저장하지 못했어요.' }, { status: 503 });
    }
    case 'import': {
      const items = parseJoined(JSON.stringify({ classes: Array.isArray(body.items) ? body.items : [] }));
      const n = await importMyJoins(client, items);
      if (n === null) return Response.json({ message: '가져오지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: 503 });
      return Response.json({ imported: n, joins: (await listMyJoins(client)) ?? [] });
    }
    case 'delete': {
      if (!validId(code)) return Response.json({ message: '입력을 확인해주세요.' }, { status: 400 });
      return (await deleteMyJoin(client, code)) ? Response.json({ deleted: true }) : Response.json({ message: '지우지 못했어요.' }, { status: 503 });
    }
    default:
      return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  }
}
