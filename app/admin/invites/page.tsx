import Link from 'next/link';
import PageContainer from '@/components/PageContainer';
import { requireAdminPage } from '@/lib/auth/admin';
import { readAdminInvites } from '@/lib/invite/store';
import { CodeRow, NewCode } from './ui';

export const dynamic = 'force-dynamic';

// 초대 쿠폰 (GAL-17): 홍보 글마다 코드를 나누면 어느 글을 보고 왔는지 셀 수 있다
export default async function AdminInvitesPage() {
  const { access } = await requireAdminPage('/admin/invites');
  if (access !== 'admin') return null;
  const data = await readAdminInvites(), site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://class.yuniq-coding.shop';
  return (
    <PageContainer className="py-16">
      <Link href="/admin" className="text-sm text-mute hover:text-mocha">← 관리자</Link>
      <h1 className="mt-4 text-2xl font-bold text-ink">초대 쿠폰</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">링크를 받은 사람이 새로 가입하면 발자국을 받아요. 글마다 코드를 따로 만들면 어느 글을 보고 왔는지 알 수 있어요.</p>
      {!data ? (
        <p role="alert" className="mt-8 rounded-2xl border border-line bg-cream px-5 py-6 text-sm text-ink-soft">DB 준비가 끝나지 않았어요. yuco-store의 202612311300_invites.sql을 실행한 뒤 새로고침해 주세요.</p>
      ) : (
        <>
          <p className="mt-6 rounded-2xl bg-cream px-5 py-4 text-sm text-ink">회원 친구 초대: 초대한 사람 <b>{data.inviters}명</b>, 가입한 친구 <b>{data.friends}명</b>, 그중 공부를 시작한 친구 <b>{data.friendsStarted}명</b></p>
          <h2 className="mt-10 font-semibold text-ink">새 코드</h2>
          <NewCode />
          <h2 className="mt-10 font-semibold text-ink">만든 코드 {data.codes.length}개</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">{data.codes.map((c) => <CodeRow key={c.code} item={c} site={site} />)}</ul>
        </>
      )}
    </PageContainer>
  );
}
