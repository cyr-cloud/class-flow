import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { lectureExtras } from '@/lib/practice/lectureLinks';
import { loadSet } from '@/lib/practice/sets';
import { blockedBy } from '@/lib/space/caseEngine';

// CLS-142 날짜 페이지 「더 해 보기 (선택)」: 그날 웹교안 이름으로 배움 오솔길 묶음과 마을 사건을 찾는다.
// 짝은 lib/practice/lectureLinks.ts 한 곳에만 적는다. 사건은 DB에서 학생 공개(on)일 때만 보인다(제목도 그때만 화면에 간다).
export interface MoreItem { icon: string; kind: string; title: string; about: string; href: string }

interface CaseRow { id: string; job: string; title: string; stars: string }

/** 학생에게 공개한 사건이면 제목과, 이 사람이 먼저 풀어야 할 앞 사건 제목. 비공개면 null */
async function caseInfo(id: string, userId: string | null): Promise<{ title: string; first: string | null } | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return null;
  const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const [f, p] = await Promise.all([
    db.from('case_files').select('id, job:doc->>job, title:doc->>title, stars:doc->>stars').eq('status', 'on').order('ord'),
    userId ? db.from('case_file_progress').select('case_id').eq('user_id', userId).not('solved_at', 'is', null) : null,
  ]);
  const rows = (f.data ?? []) as CaseRow[], me = rows.find((r) => r.id === id);
  if (!me) return null;
  const solved = new Set((p?.data ?? []).map((r) => r.case_id as string));
  const first = blockedBy(rows.map((r) => ({ ...r, stars: Number(r.stars), solved: solved.has(r.id), locked: false })), id);
  return { title: me.title, first: first?.title ?? null };
}

export async function dayMore(lecture: string | null | undefined, userId: string | null = null): Promise<MoreItem[]> {
  const link = lectureExtras(lecture);
  if (!link) return [];
  const out: MoreItem[] = [];
  const set = link.set ? loadSet(link.set) : null;
  if (set) out.push({ icon: '🌿', kind: '배움 오솔길', title: set.title, about: `복습 문제 ${set.items.length}개예요. 원하는 만큼만 풀어요`, href: `/practice/set/${set.id}` });
  const found = link.caseId ? await caseInfo(link.caseId, userId).catch(() => null) : null;
  if (found) out.push({ icon: '🗂️', kind: '사건 수첩', title: found.title, href: '/space',
    about: found.first ? `🔒 앞 사건 「${found.first}」부터 해결하면 차례로 열려요` : '마을에 들어가 사건 수첩을 열면 찾을 수 있어요' });
  return out;
}
