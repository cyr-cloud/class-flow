import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SpaceRoom from '@/components/space/SpaceRoom';
import { requireAdminPage } from '@/lib/auth/admin';
import { readHoldings } from '@/lib/characters/store';
import { PREVIEW_OWNED } from '@/lib/characters/model';
import { lookKey, readLooks, readVillage } from '@/lib/space/store';
import { PROPS } from '@/lib/space/world';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '같이 공부하기 — ClassFlow', robots: { index: false } };

// 같이 공부하기 마을 (GAME-31). 공개 전이라 관리자만.
export default async function SpacePage() {
  const { access } = await requireAdminPage('/space');
  if (access !== 'admin') notFound();
  const holdings = await readHoldings();
  // 관리자는 100명 모두 고를 수 있다. 실제로 모은 캐릭터는 앞에 둔다.
  const owned = [...new Set([...(holdings?.owned ?? []), ...PREVIEW_OWNED])];
  const worn = new Set((holdings?.costumes ?? []).filter((c) => c.wearing).map((c) => c.id));
  const choices = owned.map((id) => ({ id, look: lookKey(id, worn.has(id) ? 'xmas2026' : '') }));
  const [looks, village] = await Promise.all([
    readLooks(choices.map((c) => c.look)),
    readVillage([...new Set(PROPS.map((p) => p.kind)), 'ground-stone', 'ground-grass', 'ground-deck']),
  ]);
  if (!village) return <main className="mx-auto max-w-md px-6 py-20 text-sm text-mocha-deep" role="alert">마을 그림을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</main>;
  return <SpaceRoom choices={choices.filter((c) => looks[c.look])} firstLooks={looks} village={village} />;
}
