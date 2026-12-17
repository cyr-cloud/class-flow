export interface CaveMatch {
  id: string;
  round: number;
  phase: "question" | "review" | "won" | "lost";
  bossHp: number;
  teamHp: number;
  serverTime: string;
  deadline: string;
  hitBoss: boolean | null;
  choices: string[];
  prompt: string | null;
  choice: string | null;
  answer: string | null;
  explanation: string | null;
  weeklyClear: boolean;
  /** 이 판을 이겨서 내가 받은 발자국(GAME-184). 하루 상한에 걸리면 0 */
  reward?: number;
  /** 이 라운드 팀원별 상황(GAME-218). 푸는 중에는 냈는지만, 결과 화면에서는 낸 답과 맞힘까지. 예전 DB면 없다 */
  answers?: { name: string; me: boolean; done: boolean; /** 지금 동굴에 있는지. 나간 사람은 기다리지 않는다 */ here?: boolean; choice?: string | null; ok?: boolean }[] | null;
}

export interface CaveState {
  team: string;
  present: string[];
  attemptsLeft: number;
  match: CaveMatch | null;
}

type CaveAction =
  | { action: "enter" | "state" | "leave"; visit: string }
  | { action: "start"; visit: string; match: string | null }
  | { action: "answer"; visit: string; match: string; round: number; choice: string };

export async function caveRequest(action: CaveAction): Promise<CaveState> {
  const response = await fetch("/api/space/cave", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(action),
    keepalive: action.action === "leave",
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.message ?? "동굴에 연결하지 못했어요.");
  return data.cave;
}
