import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import LaunchForm from '@/components/launch/LaunchForm';
import PageContainer from '@/components/PageContainer';
import { galleryImageUrl } from '@/lib/gallery/model';
import { launchPath, parseLaunchId } from '@/lib/launch/model';
import { getLaunch } from '@/lib/launch/store';
import { currentUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '서비스 내용 고치기 | ClassFlow', robots: { index: false } };

export default async function EditLaunchPage({ params }: { params: Promise<{ id: string }> }) {
  const id = parseLaunchId((await params).id);
  if (!id) notFound();
  if (!(await currentUser())) redirect('/login?next=' + encodeURIComponent(launchPath(id) + '/edit'));
  const l = await getLaunch(id);
  if (!l?.mine || l.status !== 'visible') notFound();
  return (
    <PageContainer width="read" className="py-12 [word-break:keep-all]">
      <Link href={launchPath(id)} className="text-sm text-mute hover:text-mocha">← 서비스 페이지</Link>
      <h1 className="mb-8 mt-4 text-3xl font-bold text-ink">서비스 내용 고치기</h1>
      <LaunchForm old={l} images={l.images.map((path) => ({ path, url: galleryImageUrl(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '', path) }))} />
    </PageContainer>
  );
}
