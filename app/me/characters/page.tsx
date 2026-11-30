import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import CharacterRoom from '@/components/characters/CharacterRoom';
import { requireAdminPage } from '@/lib/auth/admin';
import { PREVIEW_OWNED, hideLocked } from '@/lib/characters/model';
import { readCharacters } from '@/lib/characters/store';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '내 캐릭터 — ClassFlow', robots: { index: false } };

// 내 캐릭터 (GAME-25). 공개 전이라 관리자에게만 연다(LEGAL-12).
export default async function MyCharactersPage() {
  const { access } = await requireAdminPage('/me/characters');
  if (access !== 'admin') notFound();
  const files = await readCharacters(PREVIEW_OWNED);
  return (
    <main className="mx-auto w-full max-w-[1160px] px-5 pt-8 pb-20">
      <Link href="/me" className="text-sm text-mute hover:text-mocha">← 마이페이지</Link>
      {files ? (
        <CharacterRoom roster={hideLocked(files.roster, new Set(PREVIEW_OWNED))} images={files.images} held={files.held} walks={files.walks} videos={files.videos} backgrounds={files.backgrounds} owned={PREVIEW_OWNED} />
      ) : (
        <p role="alert" className="mt-6 text-sm text-mocha-deep">캐릭터 그림을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>
      )}
    </main>
  );
}
