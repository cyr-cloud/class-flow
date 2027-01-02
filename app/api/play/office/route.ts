// 오피스에 띄운 레크레이션 찾기 (CLS-148). 오피스에 있는 동안 마을 화면이 물어본다
import { checkAdmin } from '@/lib/auth/admin';
import { officePlay, renewHost } from '@/lib/play/store';
import { rejectCrossSite } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };
export async function GET() { return Response.json({ code: await officePlay() }, { headers }); }
/** 대표 자리에 앉은 강사가 진행을 넘겨받는다. 그 판을 연 본인만 */
export async function POST(request: Request) {
  const bad = rejectCrossSite(request);
  if (bad) return bad;
  const [me, code] = [await checkAdmin({ readOnly: false }), await officePlay(true)];
  const host = me.userId && code ? await renewHost(code, me.userId) : null;
  return host ? Response.json({ code, host }, { headers }) : Response.json({ message: '이 레크레이션을 연 강사만 진행할 수 있어요.' }, { status: 403, headers });
}
