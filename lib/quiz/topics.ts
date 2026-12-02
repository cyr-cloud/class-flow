// 마을 퀴즈 주제 한 목록. 강아지 퀴즈(객관식)에 주제를 열면 퀴즈 대결(단답형) 분야도 함께 열린다(2026-12-01 사용자 결정).
// 주제를 더할 때: DB의 topic·category 값, 강아지 퀴즈 함수, 대결 문제(duel_questions)를 같이 준비한다.
// marketing: 마케팅(GA4·GTM·Clarity·지표). 대결에서 고르고, 오피스 공간(GAME-73) 강아지가 낼 주제(2026-12-02)
// python: Python 문법(기초 + 컴프리헨션·lambda·클래스·상속). 대결에서 고르고, 중세 왕국 존 강아지가 낼 주제(2026-12-02)
export const QUIZ_TOPICS = { 'ai-basic': 'AI 기초 + 트렌드', marketing: '마케팅', python: 'Python 문법' } as const;
export type QuizTopic = keyof typeof QUIZ_TOPICS;
export const isQuizTopic = (v: unknown): v is QuizTopic => typeof v === 'string' && Object.hasOwn(QUIZ_TOPICS, v);
