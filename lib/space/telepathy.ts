// 팀 텔레파시(GAME-167 · 2026-12-14): 주제에 맞는 단어 5개를 적고, 같은 단어를 적은 사람 수가 점수(DB 202612140230_team_telepathy.sql)

export interface TelepathyScore { name: string; me: boolean; score: number; words: { w: string; n: number }[] }

export interface TelepathyGame {
  id: string;
  phase: "ready" | "write" | "done";
  startsAt: string;
  deadline: string;
  topic: string | null;
  sent: number;
  mine: string[] | null;
  counted: boolean | null;
  /** 이 판으로 내가 발자국을 받았는지(하루 5판까지만, 2026-12-18) */
  paid?: boolean;
  result: { players: number; total?: number; scores?: TelepathyScore[] } | null;
}

/** present: 이 판의 창을 연 사람 수. 이 사람들이 모두 내면 바로 채점한다(GAME-217) */
export interface TelepathyState { team: boolean; members?: number; present?: number; left?: number; now?: string; game?: TelepathyGame }

export async function telepathyRequest(action: "state" | "start" | "submit", words?: string[]): Promise<TelepathyState> {
  const response = await fetch("/api/space/telepathy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ do: action, words }),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.message ?? "텔레파시에 연결하지 못했어요.");
  return data.telepathy;
}

/** 내가 ✕로 닫은 판. 그 판은 다시 띄우지 않고, until까지는 새 판도 창 대신 글로만 알린다 */
export interface TelepathySkip { id: string; until: number }
export const TELEPATHY_QUIET = 10 * 60_000;
export const skipTelepathy = (game: TelepathyState['game'], now: number): TelepathySkip | null => (game ? { id: game.id, until: game.phase !== 'done' && !game.mine ? now + TELEPATHY_QUIET : 0 } : null);
/** 팀원이 연 판을 내 화면에 어떻게 알릴까(2026-12-29 사용자 「X했는데 왜 자꾸 떠」): 창 열기 · 글로만 · 아무것도 안 함 */
export function telepathyPop(state: TelepathyState, skip: TelepathySkip | null, now: number): 'open' | 'tell' | null {
  const g = state.game;
  if (!g || g.phase === 'done' || g.mine || g.id === skip?.id) return null;
  return skip && now < skip.until ? 'tell' : 'open';
}
