import Link from 'next/link';
import TeacherApply from '@/components/me/TeacherApply';
import { checkAdmin } from '@/lib/auth/admin';
import { teacherStatus } from '@/lib/auth/teacherRequest';
import { createUserClient } from '@/lib/supabase/server';
import PageContainer from '@/components/PageContainer';

// 강사 화면에 들어왔는데 아직 강사가 아닐 때 (CLS-67): 막다른 안내 대신 여기서 바로 강사 신청 → 관리자 승인
export default async function NotTeacher() {
  const check = await checkAdmin();
  const status = check.userId ? await teacherStatus(await createUserClient({ readOnly: true }), check.userId, check.roles) : 'none';
  return (
    <PageContainer width="narrow" className="py-20">
      <p className="eyebrow">TEACHER</p>
      <h1 className="mt-3 text-2xl font-bold text-ink">강사 모드는 승인 후에 열려요</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">가입하면 학생 모드로 시작해요. 수업을 만들려면 강사 신청을 하고 관리자 승인을 받아 주세요. 강사가 돼도 학생으로 수업에 참여할 수 있어요.</p>
      {!check.userId ? (
        <Link href="/login?next=/me/courses" className="mt-6 block rounded-full bg-ink px-5 py-3 text-center text-sm font-medium text-white hover:bg-mocha-deep">로그인하고 강사 신청하기</Link>
      ) : status !== 'teacher' && <TeacherApply status={status} />}
      <Link href="/me" className="mt-8 inline-block rounded-full border border-line-strong px-5 py-2.5 text-sm text-ink-soft hover:border-mocha hover:text-mocha">
        마이페이지로
      </Link>
    </PageContainer>
  );
}
