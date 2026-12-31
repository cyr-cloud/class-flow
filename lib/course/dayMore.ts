import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { lectureExtras } from '@/lib/practice/lectureLinks';
import { loadSet } from '@/lib/practice/sets';
import { blockedBy } from '@/lib/space/caseEngine';
import { howToOpen, LOCK_ZONES } from '@/lib/space/caseZone';
import { createUserClient } from '@/lib/supabase/server';

// CLS-142 날짜 페이지 「더 해 보기 (선택)」: 그날 웹교안 이름으로 배움 오솔길 묶음과 마을 사건을 찾는다.
// 짝은 lib/practice/lectureLinks.ts 한 곳에만 적는다. 사건은 DB에서 학생 공개(on)일 때만 보인다(제목도 그때만 화면에 간다).
export interface MoreItem { icon: string; kind: string; title: string; about: string; href: string }

interface CaseRow { id: string; zones: string[]; job: string; title: string; stars: string }

/** 학생에게 공개한 사건이면 제목과, 이 사람이 먼저 풀어야 할 앞 사건 제목, 아직 못 연 존을 여는 방법. 비공개면 null */
async function caseInfo(id: string, userId: string | null): Promise<{ title: string; first: string | null; lock: string | null } | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return null;
  const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const [f, p] = await Promise.all([
    db.from('case_files').select('id, zones, job:doc->>job, title:doc->>title, stars:doc->>stars').eq('status', 'on').order('ord'),
    userId ? db.from('case_file_progress').select('case_id').eq('user_id', userId).not('solved_at', 'is', null) : null,
  ]);
  const rows = (f.data ?? []) as CaseRow[], me = rows.find((r) => r.id === id);
  if (!me) return null;
  // 존은 사람마다 열린다. 물어보지 못하면(로그인 전 등) 잠긴 것으로 보고 여는 방법을 알려 준다
  const need = LOCK_ZONES.filter((z) => rows.some((r) => r.zones.includes(z)));
  const mine = userId && need.length ? await createUserClient() : null;
  const open = await Promise.all(need.map(async (z) => !!mine && (await mine.rpc(`${z}_open_for_me`)).data === true));
  const locked = need.filter((_, i) => !open[i]);
  const solved = new Set((p?.data ?? []).map((r) => r.case_id as string));
  const first = blockedBy(rows.map((r) => ({ ...r, stars: Number(r.stars), solved: solved.has(r.id), locked: r.zones.some((z) => locked.includes(z)) })), id);
  return { title: me.title, first: first?.title ?? null, lock: howToOpen(me.zones.filter((z) => locked.includes(z))) };
}

export async function dayMore(lecture: string | null | undefined, userId: string | null = null): Promise<MoreItem[]> {
  const link = lectureExtras(lecture);
  if (!link) return [];
  const out: MoreItem[] = [];
  const set = link.set ? loadSet(link.set) : null;
  if (set) out.push({ icon: '🌿', kind: '배움 오솔길', title: set.title, about: `복습 문제 ${set.items.length}개예요. 원하는 만큼만 풀어요`, href: `/practice/set/${set.id}` });
  const found = link.caseId ? await caseInfo(link.caseId, userId).catch(() => null) : null;
  if (found) out.push({ icon: '🗂️', kind: '사건 수첩', title: found.title, href: '/space',
    about: found.lock ? `🔒 ${found.lock}` : found.first ? `🔒 앞 사건 「${found.first}」부터 해결하면 차례로 열려요` : '마을에 들어가 사건 수첩을 열면 찾을 수 있어요' });
  return out;
}
