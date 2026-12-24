// 실시간 참여 랭킹 움직임 (CLS-107) — 점수가 오르면 +N, 순위가 오르면 ▲N.
// 조별 퀴즈 리더보드(GAME-284)와 같은 연출을 수업 랭킹에도. 계산만 여기 두고 화면은 LiveRanking.

export interface RankLike { name: string; rank: number; score: number }
export interface RankChange { gain: number; up: number }

/** 앞 랭킹과 새 랭킹을 비교해 이름별 점수 증가 · 순위 상승을 낸다. 처음 보이는 이름은 +점수만 */
export function rankChanges(prev: RankLike[], next: RankLike[]): Map<string, RankChange> {
  const before = new Map(prev.map((r) => [r.name, r]));
  const out = new Map<string, RankChange>();
  for (const r of next) {
    const p = before.get(r.name);
    const gain = p ? r.score - p.score : prev.length ? r.score : 0;
    const up = p ? p.rank - r.rank : 0;
    if (gain > 0 || up > 0) out.set(r.name, { gain: Math.max(0, gain), up: Math.max(0, up) });
  }
  return out;
}
