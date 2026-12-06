import 'server-only';
import { redirect } from 'next/navigation';
import { checkAdmin } from '@/lib/auth/admin';
import { canTeach } from '@/lib/course/days';

/** 강사 과정 화면 공통: 비로그인은 로그인으로, 강사·관리자가 아니면 false(호출한 쪽이 안내) */
export async function requireTeacherPage(next: string): Promise<boolean> {
  const check = await checkAdmin();
  if (!check.userId) redirect('/login?next=' + encodeURIComponent(next));
  return canTeach(check.roles);
}
