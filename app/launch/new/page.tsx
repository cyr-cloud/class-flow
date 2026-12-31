import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import LaunchForm from '@/components/launch/LaunchForm';
import PageContainer from '@/components/PageContainer';
import { LAUNCH } from '@/lib/launch/model';
import { myLaunch } from '@/lib/launch/store';
import { nicknameSetupPath } from '@/lib/profile/nickname';
import { signupState } from '@/lib/profile/setup';
import { createUserClient, currentUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '내 서비스 올리기 | ClassFlow', robots: { index: false } };

export default async function NewLaunchPage() {
  const user = await currentUser();
  if (!user) redirect('/login?next=' + encodeURIComponent('/launch/new'));
  if (!(await signupState(await createUserClient({ readOnly: true }), user.id)).complete) redirect(nicknameSetupPath('/launch/new')); // 닉네임과 약관 동의를 먼저
  const me = await myLaunch();
  return (
    <PageContainer width="read" className="py-12 [word-break:keep-all]">
      <Link href="/launch" className="text-sm text-mute hover:text-mocha">← 서비스 발사대</Link>
      <h1 className="mt-4 text-3xl font-bold text-ink">내 서비스 올리기</h1>
      <p className="mb-8 mt-2 leading-relaxed text-ink-soft">{me?.mine.length ? '올린 뒤에 연료를 써서 후기를 부탁할 수 있어요.' : `처음 올리는 서비스는 후기 ${LAUNCH.START}개를 바로 부탁해 드려요.`} 앱 평점이나 검색 후기, 광고 클릭을 부탁하는 글은 올릴 수 없어요.</p>
      {me ? <LaunchForm /> : <p className="rounded-2xl bg-cream px-5 py-8 text-center text-sm text-ink-soft">지금은 올릴 수 없어요. 잠시 뒤 다시 해 주세요.</p>}
    </PageContainer>
  );
}
