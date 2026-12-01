// 마을 퀴즈 주제 한 목록. 강아지 퀴즈(객관식)에 주제를 열면 퀴즈 대결(단답형) 분야도 함께 열린다(2026-12-01 사용자 결정).
// 주제를 더할 때: DB의 topic·category 값, 강아지 퀴즈 함수, 대결 문제(duel_questions)를 같이 준비한다.
export const QUIZ_TOPICS = { 'ai-basic': 'AI 기초 + 트렌드' } as const;
export type QuizTopic = keyof typeof QUIZ_TOPICS;
export const isQuizTopic = (v: unknown): v is QuizTopic => typeof v === 'string' && Object.hasOwn(QUIZ_TOPICS, v);
