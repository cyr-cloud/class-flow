// 중세 왕국 드래곤 경마장 (GAME-202, 2026-12-16 사용자 「드래곤 경마장 만드는거 어때? 발자국 걸고 어떤 드래곤이 이길지 맞추는거」).
// 판·배당·결과·정산은 DB 함수(dragon_race)가 정한다. 여기는 화면이 쓰는 값과 달리는 모습 계산만 둔다.
import { PETS } from './pets.ts';

/** 경마장 문 앞. 주점이 있던 자리(lib/space/medieval.ts의 racecourse) */
export const RACE_STAND = { x: 4650, y: 1900 } as const;
export const nearRace = (p: { x: number; y: number }) => Math.abs(p.x - RACE_STAND.x) < 330 && p.y > 1800 && p.y < 1990;

/** 달리는 드래곤(DB의 1~6번 = 펫 여섯 종 순서) */
export const RACERS = PETS.map((p, i) => ({ no: i + 1, id: p.id, name: p.name }));
export const MIN_BET = 10;
/** 거는 방법: win = 1등 맞히기 · place = 3등 안에 들기(2026-12-16 사용자 「경마장 1등만 배당해?」「ㄱㄱ」) */
export type RaceKind = 'win' | 'place';
export const PLACE_RANKS = 3;
/** 이 걸기가 맞았는지(finish = 들어온 순서) */
export const raceHit = (kind: RaceKind | undefined, dragon: number, finish: number[]) => (kind === 'place' ? finish.slice(0, PLACE_RANKS).includes(dragon) : finish[0] === dragon);

export interface RaceState {
  race: number; at: number; period: number; close: number; start: number; end: number;
  odds: number[]; /** 3등 안에 들기 배당(이 규칙 전에 만들어진 판은 null) */ place?: number[] | null; finish: number[] | null; bets: Record<string, number>;
  mine: { dragon: number; amount: number; kind?: RaceKind; paid: boolean; won: number | null } | null;
  last: { race: number; dragon: number; amount: number; kind?: RaceKind; won: number | null; winner: number; rank?: number } | null;
  /** 정산됐지만 결과 창을 아직 못 본 내 판(최근 것부터, GAME-221 DB부터) */
  unseen?: { race: number; dragon: number; amount: number; kind?: RaceKind; won: number | null; winner: number; rank?: number }[];
  balance: number;
  /** 누가 어디에 걸었나(드래곤 번호 → 건 사람들) */
  who?: Record<string, { name: string; kind?: RaceKind }[]>;
  /** 드래곤마다 지금까지 1등 한 횟수 · 끝난 판 수 */
  wins?: number[]; races?: number;
}
export type RacePhase = 'bet' | 'closed' | 'run' | 'result';
export const phaseOf = (s: Pick<RaceState, 'close' | 'start' | 'end'>, at: number): RacePhase => (at < s.close ? 'bet' : at < s.start ? 'closed' : at < s.end ? 'run' : 'result');

/** 달리는 동안 드래곤이 트랙의 어디쯤인지(0~1). u는 경주가 흐른 정도(0~1), rank는 들어온 순서(0 = 1등).
 *  1등은 u 0.82에 들어오고 뒤로 갈수록 늦다. 중간에는 판·번호로 정해진 출렁임이 있어 앞뒤가 바뀌어 보이고, 끝으로 갈수록 사라진다 */
export function raceProgress(race: number, no: number, rank: number, u: number): number {
  const t = Math.min(1, Math.max(0, u));
  const base = t / (0.82 + rank * 0.035);
  const seed = ((race * 31 + no * 17) % 97) / 97;
  const sway = 0.07 * Math.sin(t * Math.PI * (2 + seed * 3) + seed * 6.28) * (1 - t) * Math.min(1, t * 6);
  return Math.min(1, Math.max(0, base + sway));
}
