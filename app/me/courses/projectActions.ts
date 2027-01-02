'use server';
// 팀 프로젝트 기간 열기, 고치기, 지우기와 팀 지우기 (CLS-21). 주강사와 관리자만: 실제 쓰기는 DB 정책(can_manage_course)이 막는다.
import { revalidatePath } from 'next/cache';
import { checkAdmin } from '@/lib/auth/admin';
import { canTeach, parseDate } from '@/lib/course/days';
import { getManagedCourse } from '@/lib/course/dayStore';
import { SLUG_PATTERN } from '@/lib/course/model';
import { UUID } from '@/lib/course/teamPages';
import { createUserClient } from '@/lib/supabase/server';

export type ProjectState = { saved?: boolean; message?: string };
const text = (form: FormData, name: string) => { const v = form.get(name); return typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim() : ''; };

async function managed(slug: string) {
  const check = await checkAdmin({ readOnly: false });
  if (!check.userId || !canTeach(check.roles) || !SLUG_PATTERN.test(slug)) return null;
  const client = await createUserClient(), course = await getManagedCourse(client, slug);
  return course ? { client, course } : null;
}

/** id가 있으면 고치고, 없으면 새로 연다 */
export async function saveProject(_prev: ProjectState, form: FormData): Promise<ProjectState> {
  const m = await managed(text(form, 'slug'));
  if (!m) return { message: '이 수업의 주강사만 할 수 있어요.' };
  const id = text(form, 'id'), title = text(form, 'title'), starts = parseDate(text(form, 'starts_on')), ends = parseDate(text(form, 'ends_on')), guide = text(form, 'guide_md');
  if (!title || title.length > 60) return { message: '기간 이름을 1자에서 60자로 적어 주세요.' };
  if (!starts || !ends || starts > ends) return { message: '시작하는 날과 끝나는 날을 확인해 주세요.' };
  if (guide.length > 5000) return { message: '안내는 5,000자까지 쓸 수 있어요.' };
  const row = { title, starts_on: starts, ends_on: ends, guide_md: guide };
  const { data, error } = UUID.test(id)
    ? await m.client.from('course_projects').update(row).eq('id', id).eq('course_id', m.course.id).select('id')
    : await m.client.from('course_projects').insert({ ...row, course_id: m.course.id }).select('id');
  if (error || !data?.length) return { message: '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.' };
  revalidatePath(`/me/courses/${m.course.slug}`);
  revalidatePath(`/courses/${m.course.slug}`);
  return { saved: true, message: UUID.test(id) ? '저장했어요.' : '기간을 열었어요. 이제 학생이 팀을 만들 수 있어요.' };
}

export async function removeProject(form: FormData): Promise<void> {
  const m = await managed(text(form, 'slug')), id = text(form, 'id');
  if (!m || !UUID.test(id)) return;
  await m.client.from('course_projects').delete().eq('id', id).eq('course_id', m.course.id);
  revalidatePath(`/me/courses/${m.course.slug}`);
}

export async function removeProjectTeam(form: FormData): Promise<void> {
  const m = await managed(text(form, 'slug')), id = text(form, 'id'), project = text(form, 'project');
  if (!m || !UUID.test(id) || !UUID.test(project)) return;
  const { data } = await m.client.from('course_projects').select('id').eq('id', project).eq('course_id', m.course.id).maybeSingle();
  if (data) await m.client.from('project_teams').delete().eq('id', id).eq('project_id', project);
  revalidatePath(`/me/courses/${m.course.slug}`);
}
