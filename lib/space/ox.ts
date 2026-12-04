// 중세 왕국 OX 퀴즈존 (GAME-84, 2026-12-03 사용자 요청). 화면과 사이트가 함께 쓰는 값.
// 마을 서버(chat-server/space.mjs)의 THRONE_SEAT·OX_ZONES·KING_MS·GHOST_MS와 같아야 한다.
// 문제와 정답은 여기 두지 않는다 — DB(ox_questions)에만 있다.
import { QUIZ_TOPICS, type QuizTopic } from '../quiz/topics.ts';

export const OX_TOPICS = Object.keys(QUIZ_TOPICS) as QuizTopic[];
export const THRONE_SEAT = { x: 2700, y: 2922 };
export const KING_MS = 5 * 60 * 1000;
export const GHOST_MS = 60 * 1000;
export const OX_SECONDS = 20;
export const OX_DAILY = 10;
export const OX_REWARD = 2;
export const OX_ZONES = {
  O: { left: 1830, right: 2700, top: 3020, bottom: 3500 },
  X: { left: 2700, right: 3570, top: 3020, bottom: 3500 },
} as const;
export type OxSide = 'O' | 'X';

/** 서 있는 자리가 O·X 구역인지(밖이면 '') */
export const oxSideAt = (x: number, y: number): OxSide | '' =>
  (Object.keys(OX_ZONES) as OxSide[]).find((k) => x >= OX_ZONES[k].left && x <= OX_ZONES[k].right && y >= OX_ZONES[k].top && y <= OX_ZONES[k].bottom) ?? '';
