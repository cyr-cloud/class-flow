import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { dayPath } from '@/lib/course/days';
import { coursePath } from '@/lib/course/model';
import type { ClassPlace } from './mine';

// CLS-63 · 2026-12-07 사용자 「과정 → 몇차시 → 복습하기 이런식으로 depth 보이게」
// 실시간 수업 코드가 붙은 차시(class_days.live_code, 끝낸 수업은 past_live_codes — CLS-63b)를 찾아 그 수업이 어느 과정·차시인지 알려 준다.
// 준비 중 과정·숨긴 차시는 주소를 주지 않는다. 「링크 있는 사람만」 과정의 열쇠는 이 수업에 실제로
// 참여한 사람(계정에 저장했거나 답·결과물을 남긴 사람)에게만 준다 — 참여 코드만 아는 사람에게는 주지 않는다.

type Row = {
  day: string; title: string; summary: string | null; visible: boolean;
  courses: { slug: string; title: string; visibility: string; access_key: string } | null;
};

export async function classPlace(code: string, joined: boolean): Promise<ClassPlace | null> {
  if (!/^[a-z0-9]{8,16}$/.test(code)) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.from('class_days')
    .select('day, title, summary, visible, courses(slug, title, visibility, access_key)')
    .or(`live_code.eq.${code},past_live_codes.cs.{${code}}`)
    .order('day', { ascending: false })
    .limit(1)
    .maybeSingle();
  const row = data as Row | null;
  if (error || !row?.courses || row.courses.visibility === 'draft') return null;
  const course = row.courses;
  const open = course.visibility === 'public' || joined;
  const key = course.visibility === 'unlisted' ? course.access_key : null;
  return {
    courseSlug: course.slug,
    courseTitle: course.title,
    courseHref: open ? coursePath(course.slug, key) : null,
    day: row.day,
    dayTitle: row.title,
    dayLabel: (row.summary ?? '').split(' · ')[0].trim() || row.title,
    dayHref: open && row.visible ? dayPath(course.slug, key, row.day) : null,
  };
}
