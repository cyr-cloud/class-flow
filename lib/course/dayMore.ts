import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { lectureExtras } from '@/lib/practice/lectureLinks';
import { loadSet } from '@/lib/practice/sets';

// CLS-142 날짜 페이지 「더 해 보기 (선택)」: 그날 웹교안 이름으로 배움 오솔길 묶음과 마을 사건을 찾는다.
// 짝은 lib/practice/lectureLinks.ts 한 곳에만 적는다. 사건은 DB에서 학생 공개(on)일 때만 보인다(제목도 그때만 화면에 간다).
export interface MoreItem { icon: string; kind: string; title: string; about: string; href: string }

async function caseTitle(id: string): Promise<string | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return null;
  const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await db.from('case_files').select('title:doc->>title').eq('id', id).eq('status', 'on').maybeSingle();
  return typeof data?.title === 'string' ? data.title : null;
}

export async function dayMore(lecture: string | null | undefined): Promise<MoreItem[]> {
  const link = lectureExtras(lecture);
  if (!link) return [];
  const out: MoreItem[] = [];
  const set = link.set ? loadSet(link.set) : null;
  if (set) out.push({ icon: '🌿', kind: '배움 오솔길', title: set.title, about: `복습 문제 ${set.items.length}개예요. 원하는 만큼만 풀어요`, href: `/practice/set/${set.id}` });
  const title = link.caseId ? await caseTitle(link.caseId).catch(() => null) : null;
  if (title) out.push({ icon: '🗂️', kind: '사건 수첩', title, about: '마을에 들어가 사건 수첩을 열면 찾을 수 있어요', href: '/space' });
  return out;
}
