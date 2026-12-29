import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { checkAdmin } from '@/lib/auth/admin';
import { safeReturnPath } from '@/lib/auth/input';
import { afterSignupPath } from '@/lib/profile/firstStep';
import { randomNickname } from '@/lib/profile/nickname';
import { signupState } from '@/lib/profile/setup';
import { createUserClient, currentUser } from '@/lib/supabase/server';
import NicknameForm from './NicknameForm';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '닉네임 — ClassFlow', robots: { index: false } };

// 첫 로그인 때 한 번 거치는 닉네임 화면. 마이페이지에서 다시 들어와 바꿀 수도 있다.
export default async function NicknamePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next: rawNext } = await searchParams;
  const user = await currentUser();
  if (!user) redirect('/login?next=' + encodeURIComponent('/me/nickname'));
  const state = await signupState(await createUserClient({ readOnly: true }), user.id);
  const current = state.nickname;
  const first = current === null;
  // 첫 화면에서 가입했으면 무엇부터 할지 보이는 마이페이지로 보낸다
  const next = first ? afterSignupPath(safeReturnPath(rawNext)) : safeReturnPath(rawNext);
  const needConsent = !state.consented; // 지금 판 약관·처리방침·만 14세 확인이 없으면 같이 받는다
  const initial = current ?? randomNickname(); // 처음이면 귀여운 랜덤 이름을 채워 둔다(실명 대신)

  return (
    <PageContainer width="narrow" className="py-20">
      <p className="eyebrow">{first ? 'WELCOME' : 'MY PAGE'}</p>
      <h1 className="mt-3 text-2xl font-bold text-ink">{first ? '닉네임을 정해주세요' : needConsent ? '약관 동의가 필요해요' : '닉네임 바꾸기'}</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        갤러리에 올린 결과물과 채팅에 이 이름으로 보여요. <b className="text-ink">실명이 아니어도 괜찮아요.</b>
        {first && ' 나중에 마이페이지에서 바꿀 수 있어요.'}
      </p>
      {!first && needConsent && (
        <p className="mt-3 rounded-xl bg-mocha-tint px-4 py-3 text-sm text-mocha-deep">결과물과 댓글을 올리려면 아래 내용을 확인하고 동의해 주세요. 한 번만 하면 돼요.</p>
      )}
      <NicknameForm initial={initial} next={next} first={first} needConsent={needConsent} staff={(await checkAdmin()).access === 'admin'} />
    </PageContainer>
  );
}
