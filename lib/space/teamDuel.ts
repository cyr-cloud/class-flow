// 팀 퀴즈 대결 (GAME-206, 2026-12-17 사용자 「추천대로 팀 퀴즈 대결 ㄱㄱ 하루 판수 제한할 필요 없을듯? 어차피 자기들 발자국 거는건데」)
// 참가자 각자 같은 발자국을 걸고, 단답형 5문제를 문제마다 먼저 맞힌 팀이 1점. 3점을 먼저 따거나 5문제가 끝났을 때 점수가 높은 팀이 이긴다.
// 진 팀 참가자가 건 만큼 잃고 그 합계를 이긴 팀 참가자가 똑같이 나눠 갖는다. 문제·채점·정산은 DB(202612170001_team_quiz_duel.sql)가 한다.
import type { QuizTopic } from "@/lib/quiz/topics";

export const TEAM_DUEL_STAKES = [1, 2, 5, 10] as const;
/** 한 문제를 푸는 시간(초) */
export const TEAM_DUEL_SECONDS = 25;
/** 이기는 점수 */
export const TEAM_DUEL_WIN = 3;
/** 팀 타격 대결(2026-12-17): 겨루는 시간(초). 6번 치기로 상대 팀 참가자를 때린 수의 팀 합계가 점수 */
export const TEAM_STRIKE_SECONDS = 15;

export interface TeamDuelSide { name: string | null; score: number; players: string[] }
export interface TeamDuelRound { no: number; question: string | null; answer: string | null; why: string | null; /** 0 아무도 못 맞힘 · 1 신청한 팀 · 2 받은 팀 */ side: 0 | 1 | 2; by?: string | null }
export interface TeamDuel {
  id: string;
  mode: "quiz" | "strike";
  /** invite 수락 기다림 · gather 참가 모으기 · ready 곧 시작 · quiz 푸는 중 · reveal 정답 보기 · strike 타격 중 · counting 결과 모으는 중 · done 끝 · closed 열리지 못함 */
  phase: "invite" | "gather" | "ready" | "quiz" | "reveal" | "strike" | "counting" | "done" | "closed";
  /** 타격 대결이면 'strike' */
  category: QuizTopic | "strike";
  stake: number;
  /** 우리 팀: 1 신청한 팀(a) · 2 받은 팀(b) */
  side: 1 | 2;
  joined: boolean;
  /** 이 단계가 끝날 때까지 남은 시간(ms) */
  left: number;
  no: number;
  a: TeamDuelSide;
  b: TeamDuelSide;
  rounds: TeamDuelRound[];
  question?: string;
  result?: "win" | "lose" | "draw";
  /** 내 발자국이 움직인 양(+ 받음, - 잃음) */
  moved?: number;
  why?: "expired" | "declined" | "cancelled" | "few" | null;
}
export interface TeamDuelState {
  team: boolean;
  name?: string | null;
  balance?: number;
  duel?: TeamDuel;
  /** 대결을 걸 수 있는 다른 팀(자세히 읽을 때만) */
  teams?: { tag: string; name: string; members: number; busy: boolean }[];
  /** 타격 대결: 마을 서버에 가져갈 시작표(참가한 사람만) */
  ticket?: string;
  wrong?: boolean;
  slow?: boolean;
}

export type TeamDuelDo =
  | { do: "state" | "accept" | "decline" | "cancel" | "join" | "leave" }
  | { do: "ask"; team: string; category: QuizTopic; stake: number; mode?: "quiz" | "strike" }
  | { do: "strike"; token: string }
  | { do: "answer"; text: string };

/** 프로필에서 팀 대결 걸기: 그 사람이 나와 다른 팀이면 그 팀, 아니면 null(DB 함수 team_duel_rival) */
export interface TeamDuelRival { tag: string; name: string; members: number; busy: boolean }
export async function teamDuelRival(name: string): Promise<TeamDuelRival | null> {
  const response = await fetch("/api/space/teamduel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "rival", name }) }).catch(() => null);
  const data = await response?.json().catch(() => null);
  return response?.ok && data?.rival && typeof data.rival.tag === "string" ? data.rival as TeamDuelRival : null;
}

export async function teamDuelRequest(body: TeamDuelDo): Promise<TeamDuelState> {
  const response = await fetch("/api/space/teamduel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await response?.json().catch(() => null);
  if (!response?.ok || !data?.teamDuel) throw Error(typeof data?.message === "string" ? data.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return data.teamDuel as TeamDuelState;
}

/** 우리 팀과 상대 팀으로 나눠 본다 */
export function teamDuelSides(d: TeamDuel): { ours: TeamDuelSide; theirs: TeamDuelSide } {
  return d.side === 1 ? { ours: d.a, theirs: d.b } : { ours: d.b, theirs: d.a };
}

/** 마을 서버가 세는 팀 타격 점수(신청한 팀, 받은 팀)와 끝난 뒤 서명한 결과 */
export interface TeamStrikeLive { id: string; hits: [number, number]; token?: string }
