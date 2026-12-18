// 드래곤 경마장 결과 창(GAME-221, 2026-12-18 사용자 「돈 걸어놓고 창 닫으면 왜 알림창 안떠? … 땄는지 잃었는지 가운데 창 뜨면서 알려줘야지」「다른데 가있어도 떠야함 이건」).
// 결과는 DB 함수(dragon_race)가 정한다. 여기는 「언제 물어볼지」와 「이미 본 판」만 브라우저에 적어 둔다.
// - 걸면 그 판이 끝나는 시각을 적어 두고(rememberRaceBet), 사이트 어느 화면에서든 그 시각이 지나면 한 번 물어본다
// - 본 판은 DB(seen)와 이 브라우저 양쪽에 적어 같은 결과 창이 두 번 뜨지 않게 한다
import type { RaceKind } from './race.ts';

export interface RaceResult { race: number; dragon: number; amount: number; kind?: RaceKind; won: number | null; winner: number; rank?: number }

const PENDING = 'classflow:race-pending';
const SEEN = 'classflow:race-seen';
/** 결승선(290초)을 지나 조금 뒤에 묻는다 */
export const RACE_SETTLE_MS = 1500;

/** 결과를 따질 판: 내가 건 판 번호와 결승선 시각(ms) */
export interface PendingRace { race: number; end: number }

const store = () => (typeof window === 'undefined' ? null : window.localStorage);

export function pendingRace(): PendingRace | null {
  try {
    const v = JSON.parse(store()?.getItem(PENDING) ?? 'null');
    return v && Number.isInteger(v.race) && Number.isFinite(v.end) ? { race: v.race, end: v.end } : null;
  } catch { return null; }
}
/** 걸었을 때(또는 걸어 둔 판을 다시 읽었을 때) 그 판이 끝나는 시각을 적어 둔다. at·end는 DB가 준 판 안의 초 */
export function rememberRaceBet(race: number, at: number, end: number) {
  try { store()?.setItem(PENDING, JSON.stringify({ race, end: Date.now() + Math.max(0, end - at) * 1000 })); } catch { /* 저장이 막혀도 마을 안 알림은 돈다 */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(PENDING));
}
export function forgetRaceBet(race?: number) {
  if (race !== undefined && pendingRace()?.race !== race) return;
  try { store()?.removeItem(PENDING); } catch { /* 무시 */ }
}
/** 걸어 둔 판이 바뀌면(이 창이든 다른 창이든) 부른다 */
export function onPendingChange(fn: () => void) {
  const storage = (e: StorageEvent) => { if (e.key === PENDING || e.key === SEEN) fn(); };
  window.addEventListener(PENDING, fn);
  window.addEventListener('storage', storage);
  return () => { window.removeEventListener(PENDING, fn); window.removeEventListener('storage', storage); };
}

/** 본 판 표시. 한 컴퓨터를 여럿이 쓰는 교실도 있어 판 번호에 드래곤 · 건 수 · 방법까지 붙여 다른 사람의 같은 판과 섞이지 않게 한다 */
export const resultKey = (r: Pick<RaceResult, 'race' | 'dragon' | 'amount' | 'kind'>) => `${r.race}:${r.dragon}:${r.amount}:${r.kind ?? 'win'}`;
function seenList(): string[] {
  try {
    const v = JSON.parse(store()?.getItem(SEEN) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch { return []; }
}
export const raceSeen = (r: Pick<RaceResult, 'race' | 'dragon' | 'amount' | 'kind'>) => seenList().includes(resultKey(r));

/** 결과를 봤다: 이 브라우저에 적고 DB에도 알린다(다른 기기 · 다른 창에서 다시 뜨지 않게) */
export function markRaceSeen(r: Pick<RaceResult, 'race' | 'dragon' | 'amount' | 'kind'>) {
  const list = seenList(), key = resultKey(r);
  if (!list.includes(key)) {
    try { store()?.setItem(SEEN, JSON.stringify([...list, key].slice(-30))); } catch { /* 무시 */ }
  }
  forgetRaceBet(r.race);
  void fetch('/api/space/race', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: 'seen', race: r.race }) }).catch(() => null);
}

/** 이번에 보여 줄 결과: DB의 unseen이 있으면 그것, 옛 DB면 걸어 둔 판과 같은 last만. 이미 본 판은 뺀다(오래된 것부터) */
export function resultsToShow(s: { unseen?: RaceResult[] | null; last: RaceResult | null }, pending: PendingRace | null): RaceResult[] {
  const list = Array.isArray(s.unseen) ? s.unseen : s.last && pending && s.last.race === pending.race ? [s.last] : [];
  return list.filter((r) => !raceSeen(r)).sort((a, b) => a.race - b.race);
}

/** 경마장 창이 열려 있으면 결과는 그 창이 보여 준다(가운데 창은 기다린다) */
let dialogOpen = false;
export function setRaceDialogOpen(open: boolean) {
  dialogOpen = open;
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(PENDING));
}
export const raceDialogIsOpen = () => dialogOpen;

/** 마을이 방금 읽은 경마장 상태를 결과 창에 넘긴다(마을에 들어올 때 다른 기기에서 건 판 · 못 본 결과도 챙기게) */
export const RACE_CHECK = 'classflow:race-check';
export function raceChecked(state: unknown) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(RACE_CHECK, { detail: state }));
}

/** 마을 화면이 열려 있으면 결과 창의 「경마장 보기」가 경마장 창을 연다 */
let opener: (() => void) | null = null;
export function setRaceOpener(fn: (() => void) | null) { opener = fn; }
export const raceOpener = () => opener;
