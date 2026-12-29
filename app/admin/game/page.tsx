import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdminPage } from '@/lib/auth/admin';
import { createUserClient } from '@/lib/supabase/server';
import GameSwitch from './ui';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '캐릭터와 마을 열기 — ClassFlow', robots: { index: false } };

export default async function AdminGamePage() {
  const { access } = await requireAdminPage('/admin/game');
  if (access !== 'admin') return null;
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc('admin_game_open');
  return (
    <PageContainer className="py-16">
      <Link href="/admin" className="text-sm text-mute hover:text-mocha">← 관리자</Link>
      <h1 className="mt-3 text-2xl font-bold text-ink">캐릭터와 마을 열기</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">열면 약관에 동의하고 닉네임을 정한 회원이 첫 알 뽑기, 내 캐릭터, 옷장, 마을, 수업 화면의 걷는 캐릭터, 알림을 써요. 로그인하지 않은 학생의 수업 화면은 그대로예요. 닫으면 회원에게 점검 중으로 보이고, 모은 캐릭터와 의상은 지워지지 않아요.</p>
      {error ? <p role="alert" className="mt-6 text-sm text-mocha-deep">지금 상태를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p> : <GameSwitch open={data === true} />}
      <section className="mt-8 rounded-2xl border border-line-strong bg-paper px-5 py-5 text-sm text-ink-soft">
        <h2 className="font-semibold text-ink">외부 학생에게 열기 전에 확인</h2>
        <ul className="mt-2 grid list-disc gap-1 pl-5">
          <li>처리방침, 약관에 캐릭터, 마을(닉네임, 모은 캐릭터, 접속과 대화) 내용을 넣고 전문가 검토</li>
          <li>마을 대화의 신고, 내보내기 기준과 만 14~18세 이용자 보호</li>
          <li>AI 그림, 목소리의 이용 조건과 AI 표시</li>
          <li>동시 접속 시험과 자동 백업이 있는 요금제</li>
        </ul>
      </section>
    </PageContainer>
  );
}
