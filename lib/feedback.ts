// 마을 우편함 (GAME-62)
export const FEEDBACK_BUCKET = 'feedback';
export const FEEDBACK_KIND: Record<string, string> = { bug: '🐞 버그', idea: '💡 의견', etc: '✉️ 기타' };
export const FEEDBACK_STATUS = { new: '새 편지', doing: '고치는 중', done: '끝' } as const;
export type FeedbackStatus = keyof typeof FEEDBACK_STATUS;
export interface Feedback { id: number; nickname: string | null; kind: string; body: string; device: string; images: string[]; status: FeedbackStatus; created_at: string }
