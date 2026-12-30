import Link from 'next/link';
import PageContainer from '@/components/PageContainer';
import { requireAdminPage } from '@/lib/auth/admin';
import { readStallAdmin } from '@/lib/space/stalls';
import { createUserClient } from '@/lib/supabase/server';
import StallList from './list';

export const dynamic = 'force-dynamic';

// 야시장 입점 신청(GAME-309): 확인하고 승인하면 빈 천막 1, 2, 3번에 차례로 들어간다
export default async function AdminStallsPage() {
  const { access } = await requireAdminPage('/admin/stalls');
  if (access !== 'admin') return null;
  const list = await readStallAdmin(await createUserClient({ readOnly: true }));
  return (
    <PageContainer className="py-16 [word-break:keep-all]">
      <Link href="/admin" className="text-sm text-mute hover:text-mocha">← 관리자</Link>
      <h1 className="mt-4 text-2xl font-bold text-ink">야시장 입점 신청</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">남의 캐릭터, 상표, 실제 얼굴, 실명이 있는지 보고 승인해요. 한 주말에 세 개까지예요. 브랜드 이름과 로고도 함께 확인돼요.</p>
      <StallList list={list} />
    </PageContainer>
  );
}
