import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { checkGame } from '@/lib/auth/game';
import { createUserClient } from '@/lib/supabase/server';
import { readFootprints } from '@/lib/footprints/store';
import { actScene, canOpen, enterSpot, newState, sceneView, settleRooms, shownCases, starsOf, viewCase, type CaseDoc, type CaseState } from '@/lib/space/caseEngine';
import { caseZone, LOCK_ZONES } from '@/lib/space/caseZone';

export const dynamic = 'force-dynamic';

// 사건 파일(GAME-292). { do: 'list' } · { do: 'enter', case, spot } · { do: 'scene', case, scene } · { do: 'act', case, scene, act } · { do: 'again', case }
// 사건 자료와 정답은 DB case_files 에만 있고 서버(service_role)만 읽는다. 채점은 caseEngine, 저장은 case_file_save(rev로 겹쳐 쓰기를 막는다).
const headers = { 'Cache-Control': 'private, no-store' }, ZONES = LOCK_ZONES;
const no = (message: string, status = 400) => Response.json({ message }, { status, headers });
interface FileRow { id: string; zones: string[]; doc: CaseDoc; status: string; reward: number }
interface ProgressRow { case_id: string; state: CaseState; rev: number; solved_at: string | null; best?: number }

export async function POST(req: Request) {
  const me = await checkGame({ readOnly: false });
  if (!me.open || !me.userId) return no('아직 쓸 수 없어요.', me.access === 'anonymous' ? 401 : 403);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return no('사건 파일을 준비 중이에요.', 503);
  const body = await req.json().catch(() => null) as Record<string, unknown> | null, user = me.userId;
  if (!body) return no('잘못된 요청입니다.');
  // 적다 만 답을 브라우저에 계정마다 따로 두는 데 쓰는 값. 마을의 pid 는 접속할 때마다 바뀌어서 쓸 수 없다
  const who = createHash('sha256').update(`casefile:${user}`).digest('hex').slice(0, 12);
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const boss = me.access === 'admin', can = boss ? ['admin', 'on'] : ['on'];
  const lockedOf = async (files: { zones: string[] }[]) => {
    const need = ZONES.filter((z) => files.some((f) => f.zones.includes(z)));
    if (!need.length) return [];
    const mine = await createUserClient(), open = await Promise.all(need.map(async (z) => (await mine.rpc(`${z}_open_for_me`)).data === true));
    return need.filter((_, i) => !open[i]);
  };

  if (body.do === 'list') {
    const [f, p] = await Promise.all([db.from('case_files').select('id, zones, doc, status, reward').in('status', can).order('ord'), db.from('case_file_progress').select('case_id, state, rev, solved_at, best').eq('user_id', user)]);
    if (f.error || p.error) return no('사건 파일을 불러오지 못했어요.', 503);
    const files = f.data as FileRow[], prog = new Map((p.data as ProgressRow[]).map((r) => [r.case_id, r])), locked = await lockedOf(files);
    const shown = shownCases(files.map((x) => ({ id: x.id, job: x.doc.job, solved: !!prog.get(x.id)?.solved_at, begun: prog.has(x.id), locked: x.zones.some((z) => locked.includes(z)), stars: x.doc.stars })));
    // 아직 안 보이는 사건은 제목도 보내지 않고 직무와 열리는 존만 알린다
    const later = files.filter((x) => !shown.has(x.id)).map((x) => ({ job: x.doc.job, card: !!x.doc.card, zone: caseZone(x.zones) }));
    return Response.json({ later, cases: files.filter((x) => shown.has(x.id)).map((x) => {
      const r = prog.get(x.id), lock = x.zones.filter((z) => locked.includes(z)), v = viewCase(x.id, x.doc, settleRooms(x.doc, r?.state ?? newState(x.doc)), !!r?.solved_at);
      return { ...v, who, boss, reward: x.reward, best: r?.best ?? 0, zones: x.zones, locked: lock, ...(lock.length ? { spots: [], todo: [] } : {}) };
    }) }, { headers });
  }

  const id = typeof body.case === 'string' && /^[a-z]{2}\d{2}$/.test(body.case) ? body.case : null;
  if (!id) return no('잘못된 요청입니다.');
  const [f, p, all, ps] = await Promise.all([db.from('case_files').select('id, zones, doc, status, reward').eq('id', id).in('status', can).maybeSingle(), db.from('case_file_progress').select('case_id, state, rev, solved_at, best').eq('user_id', user).eq('case_id', id).maybeSingle(),
    db.from('case_files').select('id, zones, job:doc->>job, stars:doc->>stars').in('status', can).order('ord'), db.from('case_file_progress').select('case_id, solved_at').eq('user_id', user)]);
  if (f.error || p.error || all.error || ps.error) return no('사건 파일을 불러오지 못했어요.', 503);
  const file = f.data as FileRow | null, row = p.data as ProgressRow | null;
  if (!file) return no('열린 사건이 없어요.', 404);
  const list = all.data as { id: string; zones: string[]; job: string; stars: string }[], locks = await lockedOf(list), locked = file.zones.filter((z) => locks.includes(z));
  const solvedIds = new Set((ps.data as { case_id: string; solved_at: string | null }[]).filter((r) => r.solved_at).map((r) => r.case_id));
  if (!shownCases(list.map((x) => ({ id: x.id, job: x.job, solved: solvedIds.has(x.id), begun: (ps.data as { case_id: string }[]).some((r) => r.case_id === x.id), locked: x.zones.some((z) => locks.includes(z)), stars: Number(x.stars) }))).has(id)) return no('앞 사건을 먼저 풀어야 열려요.', 403);
  if (locked.length) return no('아직 열리지 않은 사건이에요.', 403);
  const doc = file.doc, s: CaseState = settleRooms(doc, structuredClone(row?.state ?? newState(doc)));
  const view = (st: CaseState, solved = false) => ({ ...viewCase(id, doc, st, !!row?.solved_at || solved), who, boss, reward: file.reward, best: Math.max(row?.best ?? 0, solved ? starsOf(doc, st) : 0), zones: file.zones, locked: [] });
  const save = async (st: CaseState, solved: boolean) => {
    const { data, error } = await db.rpc('case_file_save', { p_user: user, p_case: id, p_rev: row?.rev ?? 0, p_state: st, p_solved: solved, p_stars: solved ? starsOf(doc, st) : 0 });
    const r = data as { ok?: boolean; won?: number; bonus?: number } | null;
    return error || !r?.ok ? null : r;
  };
  const scene = typeof body.scene === 'string' && Object.hasOwn(doc.scenes, body.scene) ? body.scene : null;

  if (body.do === 'enter') {
    const r = enterSpot(doc, s, typeof body.spot === 'string' ? body.spot : '');
    if (!r) return Response.json({ view: view(s) }, { headers });
    return Response.json('scene' in r ? { scene: sceneView(r.scene, doc, s), view: view(s) } : { idle: r, view: view(s) }, { headers });
  }
  // 관리자만: 풀지 않고 완료로 표시해 다음 사건을 연다(2026-12-28 사용자 「관리자한테만 완료하기 버튼」). 발자국은 주지 않고 메달(best)도 남기지 않는다
  if (body.do === 'finish') {
    if (!boss) return no('관리자만 할 수 있어요.', 403);
    s.done = [...new Set([...s.done, doc.taken, doc.solved])];
    const now = new Date().toISOString(), rev = row?.rev ?? 0, table = db.from('case_file_progress');
    const { data, error } = row ? await table.update({ state: s, rev: rev + 1, solved_at: row.solved_at ?? now, updated_at: now }).eq('user_id', user).eq('case_id', id).eq('rev', rev).select('rev') : await table.insert({ user_id: user, case_id: id, state: s, rev: 1, solved_at: now }).select('rev');
    return error || !data?.length ? no('잠시 뒤 다시 해 주세요.', 409) : Response.json({ view: view(s) }, { headers });
  }
  if (body.do === 'again') {
    if (!s.done.includes(doc.solved)) return no('해결한 사건만 다시 풀 수 있어요.');
    const fresh = newState(doc);
    return (await save(fresh, false)) ? Response.json({ view: view(fresh) }, { headers }) : no('잠시 뒤 다시 해 주세요.', 409);
  }
  if (!scene || !canOpen(doc, s, scene)) return no('지금은 열 수 없는 장면이에요.', 409);
  if (body.do === 'scene') return Response.json({ scene: sceneView(scene, doc, s), view: view(s) }, { headers });
  if (body.do === 'act' && body.act && typeof body.act === 'object') {
    const before = JSON.stringify(s), out = actScene(scene, doc, s, body.act as Record<string, unknown>);
    if (!out) return no('잘못된 요청입니다.');
    const solved = s.done.includes(doc.solved);
    let won = 0, bonus = 0;
    if (JSON.stringify(s) !== before) { const r = await save(s, solved); if (!r) return no('다른 창에서 사건을 진행했어요. 창을 닫고 다시 열어 주세요.', 409); won = r.won ?? 0; bonus = r.bonus ?? 0; }
    const next = out.end ? (out.next && canOpen(doc, s, out.next) ? out.next : undefined) : out.redo ? scene : undefined;
    return Response.json({ out: { ...out, next: undefined }, scene: next ? sceneView(next, doc, s) : undefined, view: view(s, solved), ...(won || bonus ? { won, bonus, footprints: await readFootprints() } : {}) }, { headers });
  }
  return no('잘못된 요청입니다.');
}
