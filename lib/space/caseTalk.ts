// 사건 대화 · 심문(방탈출 GAME-270, 2026-12-24 사용자 「역전재판 이런걸 진짜 재밌게 했거든」 「크라임씬처럼 서로 의심하게 … 스토리를 다양하게 계속 추가할예정」).
// 화면이 받는 모양만 있다. 어느 말이 거짓인지, 어떤 증거가 맞는지는 서버의 대답(TalkReply)으로만 알 수 있다.
/** 앞의 셋은 누구나, 뒤의 셋(뾰로통 · 울먹 · 활짝)은 중요한 인물만. 없으면 calm 을 쓴다 */
export type Mood = 'calm' | 'shock' | 'smile' | 'huff' | 'tear' | 'laugh';
export type Faces = { calm: string } & Partial<Record<Mood, string>>;
/** 말풍선 하나. who 가 '나'면 인물 그림은 그대로 두고 말만 나온다 */
export interface Beat { who: string; text: string; mood?: Mood; shout?: string; hit?: boolean; img?: string }
export interface Evidence { id: string; icon: string; name: string; desc: string; img?: string }
export interface TalkLine { id: string; text: string }
export interface TalkView {
  id: string; who: string; role: string; bg: string;
  faces: Record<string, Faces>;
  /** 뒤에 둘러선 사람들 */
  crowd?: string[];
  /** 물어볼 것 */
  asks: { id: string; label: string; done: boolean }[];
  /** 증언(한 문장씩 넘기며 캐묻고 증거를 내민다). 없으면 그냥 대화 */
  lines?: { title: string; list: TalkLine[] };
  lamps?: { left: number; max: number };
}
export type TalkAct = { do: 'ask'; id: string } | { do: 'press'; line: string } | { do: 'show'; evidence: string; line?: string };
export interface TalkReply { beats: Beat[] }
