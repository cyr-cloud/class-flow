import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdminPage } from '@/lib/auth/admin';
import type { QuizQuestion } from '@/lib/quiz/model';
import { createUserClient } from '@/lib/supabase/server';
import QuizAdmin from './ui';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '강아지 퀴즈 — ClassFlow', robots: { index: false } };

export default async function AdminQuizPage() {
  const { access } = await requireAdminPage('/admin/quiz');
  if (access !== 'admin') return null;
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc('admin_quiz_list');
  return (
    <PageContainer className="py-16">
      <Link href="/admin" className="text-sm text-mute hover:text-mocha">← 관리자</Link>
      <h1 className="mt-3 text-2xl font-bold text-ink">강아지 퀴즈</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">마을 강아지가 내는 4지선다 문제예요. 새로 넣은 문제는 「확인 전」이고, 켠 문제만 마을에 나와요. 지금 마을에는 AI 기초와 트렌드(Z1, Z2, T) 문제만 나오고, 트렌드 문제는 4주가 지나면 저절로 빠져요. 강아지 여섯 마리가 한 마리당 하루 한 문제를 내고, 맞히면 발자국 2, 한 번 틀리면 그날은 끝나요.</p>
      {error ? <p role="alert" className="mt-6 text-sm text-mocha-deep">문제를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p> : <QuizAdmin list={(data ?? []) as QuizQuestion[]} />}
    </PageContainer>
  );
}
