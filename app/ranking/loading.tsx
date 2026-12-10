// 레벨 랭킹을 불러오는 동안 바로 보이는 자리 (GAME-144)
import PageContainer from '@/components/PageContainer';
export default function Loading() {
  return (
    <PageContainer className="py-16">
      <p className="eyebrow">LEVEL RANKING</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">🏆 레벨 랭킹</h1>
      <p className="mt-4 text-sm text-ink-soft">순위를 불러오는 중이에요…</p>
      <div className="mt-6 grid gap-2">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-cream" />)}
      </div>
    </PageContainer>
  );
}
