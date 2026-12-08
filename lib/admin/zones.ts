// 존 열림 현황(GAME-92, 2026-12-04 사용자 요청 「지금 유저들이 어느 존까지 열었는지도 볼 수 있는 관리자 페이지 있었음 좋겠어, 그래야 다음존 개발하지」).
// DB 함수 admin_zone_stats(202612040046)는 회원마다 가진 캐릭터 번호 묶음만 준다(누구인지는 없음, 관리자 계정은 빠짐).
// 202612080003(GAME-120, 「누가 뚫었는지도 볼수잇음 좋겠어」)부터 people(닉네임 + 번호 묶음)도 줘서 컬렉션마다 연 회원 이름을 보여 준다.
// 컬렉션·존이 열리는 규칙은 마을과 같은 openCollections · openSpaces를 그대로 쓴다. 순수 함수만 둬서 테스트한다.
import { COLLECTIONS, openCollections, openSpaces, type Character } from '../characters/model.ts';

export interface ZoneStatsRaw { members: number; owned: number[][]; people?: { name: string | null; ids: number[] }[] }
export interface CollectionRow { name: string; space: string | null; size: number; opened: number; completed: number; who: string[]; done: string[] }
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
  // people가 있으면 이름과 함께 센다. 없으면(예전 DB) 이름 없이 owned만
  const people = Array.isArray(raw?.people) ? raw.people.filter((p) => p && Array.isArray(p.ids)) : null;
  const owned = people ? people.map((p) => p.ids) : (raw?.owned ?? []).filter((ids) => Array.isArray(ids));
  const members = Math.max(raw?.members ?? 0, owned.length);
  const sizes = new Map<string, Set<number>>();
  for (const c of roster) (sizes.get(c.col) ?? sizes.set(c.col, new Set()).get(c.col)!).add(c.id);
  // 캐릭터가 아직 없는 회원도 첫 컬렉션은 열려 있다
  const empty = members - owned.length;
  const opened = new Map<string, number>(), completed = new Map<string, number>(), entered = new Map<string, number>(), last = new Map<string, number>();
  const who = new Map<string, string[]>(), done = new Map<string, string[]>();
  const add = (m: Map<string, number>, k: string, n = 1) => m.set(k, (m.get(k) ?? 0) + n);
  const put = (m: Map<string, string[]>, k: string, name: string | undefined) => { if (name !== undefined) (m.get(k) ?? m.set(k, []).get(k)!).push(name); };
  const all = [...owned, ...Array.from({ length: empty }, () => [] as number[])];
  all.forEach((ids, i) => {
    const name = people ? (people[i]?.name?.trim() || '(닉네임 없음)') : undefined;
    const cols = openCollections(roster, ids);
    cols.forEach((c) => { add(opened, c); put(who, c, name); });
    openSpaces(roster, ids).forEach((s) => add(entered, s));
    if (cols.length) add(last, cols[cols.length - 1]);
    for (const [col, set] of sizes) if (set.size && [...set].every((id) => ids.includes(id))) { add(completed, col); put(done, col, name); }
  });
  const sorted = (a: string[] | undefined) => [...(a ?? [])].sort((x, y) => x.localeCompare(y, 'ko'));
  return {
    members,
    withCharacter: owned.filter((ids) => ids.length).length,
    collections: COLLECTIONS.map((c) => ({ name: c.name, space: c.space ?? null, size: sizes.get(c.name)?.size ?? 0, opened: opened.get(c.name) ?? 0, completed: completed.get(c.name) ?? 0, who: sorted(who.get(c.name)), done: sorted(done.get(c.name)) })),
    zones: COLLECTIONS.flatMap((c) => (c.space ? [{ space: c.space, name: c.name, entered: entered.get(c.space) ?? 0 }] : [])),
    furthest: COLLECTIONS.map((c) => ({ name: c.name, count: last.get(c.name) ?? 0 })).filter((r) => r.count),
  };
}

/** 회원 대비 비율(0~100, 정수). 회원이 0이면 0 */
export const percentOf = (n: number, all: number) => (all > 0 ? Math.round((n / all) * 100) : 0);
