// 레벨 랭킹 (GAME-144, 2026-12-10). 사이트에서 로그인한 회원끼리 보는 전체 레벨 순위.
// 마을 게시판 「명예의 전당」(이번 달 부문별 상위 3명)과 헷갈리지 않게 이름을 「레벨 랭킹」으로 했다(사용자 선택).
// DB level_ranking()이 경험치 순 상위 50명(동점 같은 등수)과 내 순위를 내려준다. 남의 계정 id는 오지 않는다.
import { levelOf } from '../footprints/level.ts';
import { lookKey } from '../characters/model.ts';

export const RANKING_TOP = 50;

export interface RankingRow { rank: number; name: string; xp: number; level: number; me: boolean; look: string | null }
export interface MyRanking { rank: number | null; xp: number; level: number; hidden: boolean }
export interface LevelRanking { top: RankingRow[]; me: MyRanking }

type RawRow = { rank?: unknown; name?: unknown; xp?: unknown; me?: unknown; char?: unknown; costume?: unknown };
type Raw = { top?: unknown; me?: { rank?: unknown; xp?: unknown; hidden?: unknown } };

const int = (v: unknown) => (typeof v === 'number' && Number.isSafeInteger(v) ? v : null);

/** DB 결과를 화면에 쓸 모양으로. 이상한 줄은 버린다 */
export function parseRanking(raw: unknown): LevelRanking | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Raw;
  const top = (Array.isArray(r.top) ? (r.top as RawRow[]) : []).flatMap((x) => {
    const rank = int(x.rank), xp = int(x.xp), char = int(x.char);
    if (rank === null || xp === null || typeof x.name !== 'string') return [];
    return [{ rank, name: x.name, xp, level: levelOf(xp).level, me: x.me === true, look: char && char > 0 ? lookKey(char, typeof x.costume === 'string' ? x.costume : '') : null }];
  });
  const xp = Math.max(0, int(r.me?.xp) ?? 0);
  return { top, me: { rank: int(r.me?.rank), xp, level: levelOf(xp).level, hidden: r.me?.hidden === true } };
}
