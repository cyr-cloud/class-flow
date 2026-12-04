// 존 열림 현황(GAME-92, 2026-12-04 사용자 요청 「지금 유저들이 어느 존까지 열었는지도 볼 수 있는 관리자 페이지 있었음 좋겠어, 그래야 다음존 개발하지」).
// DB 함수 admin_zone_stats(202612040046)는 회원마다 가진 캐릭터 번호 묶음만 준다(누구인지는 없음, 관리자 계정은 빠짐).
// 컬렉션·존이 열리는 규칙은 마을과 같은 openCollections · openSpaces를 그대로 쓴다. 순수 함수만 둬서 테스트한다.
import { COLLECTIONS, openCollections, openSpaces, type Character } from '../characters/model.ts';

export interface ZoneStatsRaw { members: number; owned: number[][] }
export interface CollectionRow { name: string; space: string | null; size: number; opened: number; completed: number }
export interface ZoneRow { space: string; name: string; entered: number }
export interface ZoneSummary {
  members: number;        // 약관에 동의하고 가입을 마친 회원(관리자 빼고)
  withCharacter: number;  // 캐릭터를 하나라도 가진 회원
  collections: CollectionRow[];
  zones: ZoneRow[];       // 마을 공간(오피스·중세 왕국…)에 들어갈 수 있는 회원
  furthest: { name: string; count: number }[]; // 가장 뒤 컬렉션 기준으로 회원을 한 번씩만 센다
}

/** 마을은 모두에게 열려 있으므로 따로 세지 않는다. 공간 이름은 COLLECTIONS 순서 */
export function zoneSummary(raw: ZoneStatsRaw | null, roster: Character[]): ZoneSummary {
  const owned = (raw?.owned ?? []).filter((ids) => Array.isArray(ids));
  const members = Math.max(raw?.members ?? 0, owned.length);
  const sizes = new Map<string, Set<number>>();
  for (const c of roster) (sizes.get(c.col) ?? sizes.set(c.col, new Set()).get(c.col)!).add(c.id);
  // 캐릭터가 아직 없는 회원도 첫 컬렉션은 열려 있다
  const empty = members - owned.length;
  const opened = new Map<string, number>(), completed = new Map<string, number>(), entered = new Map<string, number>(), last = new Map<string, number>();
  const add = (m: Map<string, number>, k: string, n = 1) => m.set(k, (m.get(k) ?? 0) + n);
  for (const ids of [...owned, ...Array.from({ length: empty }, () => [] as number[])]) {
    const cols = openCollections(roster, ids);
    cols.forEach((c) => add(opened, c));
    openSpaces(roster, ids).forEach((s) => add(entered, s));
    if (cols.length) add(last, cols[cols.length - 1]);
    for (const [col, set] of sizes) if (set.size && [...set].every((id) => ids.includes(id))) add(completed, col);
  }
  return {
    members,
    withCharacter: owned.filter((ids) => ids.length).length,
    collections: COLLECTIONS.map((c) => ({ name: c.name, space: c.space ?? null, size: sizes.get(c.name)?.size ?? 0, opened: opened.get(c.name) ?? 0, completed: completed.get(c.name) ?? 0 })),
    zones: COLLECTIONS.flatMap((c) => (c.space ? [{ space: c.space, name: c.name, entered: entered.get(c.space) ?? 0 }] : [])),
    furthest: COLLECTIONS.map((c) => ({ name: c.name, count: last.get(c.name) ?? 0 })).filter((r) => r.count),
  };
}

/** 회원 대비 비율(0~100, 정수). 회원이 0이면 0 */
export const percentOf = (n: number, all: number) => (all > 0 ? Math.round((n / all) * 100) : 0);
