import { adminApiGuard } from '@/lib/auth/admin';
import { gameApiGuard } from '@/lib/auth/game';
import { authConfig } from '@/lib/auth/config';
import { COSTUMES, forSale, JOB, JOB_IDS, LAST_ID, LETTERS, XMAS } from '@/lib/characters/model';
import { buyCharacter, openEgg, openLetter, resetMyCharacters, setAvatar, wearCostume } from '@/lib/characters/store';

export const dynamic = 'force-dynamic';

// 알 열기 (GAME-29). 캐릭터를 열어 둔 사람만, 확인용(test·reset)은 관리자만. 추첨과 "계정당 한 번"은 DB 함수가 지킨다.
// avatar: 대표 캐릭터 정하기 { id }
// letter: 유코 강사의 쪽지 열기 { kind: 'xmas2026' | 'sheep2027' }(없으면 크리스마스) · wear: 의상 갈아입기 { id, on, costume }
// buy: 발자국으로 캐릭터 데려오기 { id }(GAME-139)
// signup: 가입 첫 알 · test: 관리자 확인용 알 · reset: 관리자 본인 기록 처음으로
const ACTIONS = ['signup', 'test', 'reset', 'letter', 'wear', 'avatar', 'buy'] as const;

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (!ACTIONS.includes(action as (typeof ACTIONS)[number])) return Response.json({ message: '찾을 수 없는 요청입니다.' }, { status: 404 });
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) {
    return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  }
  if (!authConfig()) return Response.json({ message: '로그인 서비스를 준비 중입니다.' }, { status: 503 });
  const blocked = await (action === 'test' || action === 'reset' ? adminApiGuard() : gameApiGuard());
  if (blocked) return blocked;
  try {
    if (action === 'reset') {
      await resetMyCharacters();
      return Response.json({ message: '처음으로 되돌렸어요.' });
    }
    if (action === 'letter') {
      const raw = await request.text();
      const kind = raw ? (raw.length < 100 ? JSON.parse(raw)?.kind : null) : XMAS;
      if (typeof kind !== 'string' || !Object.hasOwn(LETTERS, kind)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      return Response.json(await openLetter(kind), { headers: { 'Cache-Control': 'private, no-store' } });
    }
    if (action === 'buy') {
      const raw = await request.text();
      const body = raw.length < 100 ? JSON.parse(raw) : null;
      if (!forSale(body?.id)) return Response.json({ message: '아직 데려올 수 없는 캐릭터예요.' }, { status: 400 });
      const expected = typeof body.expected === 'number' && Number.isSafeInteger(body.expected) && body.expected > 0 ? body.expected : null;
      const err = await buyCharacter(body.id, expected);
      return Response.json({ message: err ?? '데려왔어요!' }, { status: err ? 409 : 200, headers: { 'Cache-Control': 'private, no-store' } });
    }
    if (action === 'wear' || action === 'avatar') {
      const raw = await request.text();
      const body = raw.length < 200 ? JSON.parse(raw) : null;
      if (!Number.isInteger(body?.id) || body.id < 1 || body.id > LAST_ID || (action === 'wear' && typeof body.on !== 'boolean')) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      if (action === 'avatar') {
        const ok = await setAvatar(body.id);
        return Response.json({ message: ok ? '대표 캐릭터로 정했어요.' : '모은 캐릭터만 고를 수 있어요.' }, { status: ok ? 200 : 403 });
      }
      const costume = body.costume ?? XMAS;
      if (typeof costume !== 'string' || !Object.hasOwn(COSTUMES, costume) || (costume === JOB && !JOB_IDS.includes(body.id))) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const done = await wearCostume(body.id, body.on, costume);
      return Response.json({ message: done ? '갈아입었어요.' : '받은 의상이 아니에요.' }, { status: done ? 200 : 404 });
    }
    const result = await openEgg(action === 'signup' ? 'signup' : 'test');
    if (!result) return Response.json({ message: '모든 캐릭터를 모았어요.' }, { status: 409 });
    return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (e) {
    console.error('[egg]', e);
    const what = action === 'letter' ? '쪽지를 열지 못했어요' : action === 'wear' ? '갈아입지 못했어요' : action === 'avatar' ? '대표 캐릭터를 정하지 못했어요' : action === 'reset' ? '되돌리지 못했어요' : '알을 열지 못했어요';
    return Response.json({ message: `${what}. 잠시 뒤 다시 눌러 주세요.` }, { status: 503 });
  }
}
