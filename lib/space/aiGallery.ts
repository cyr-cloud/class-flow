// 크리에이터 스튜디오 AI 갤러리 · 이달의 주제전(GAME-233, 2026-12-19 · 2026-12-22 월별로). 브라우저 · 서버가 같이 쓰는 값.
// 저장 · 권한 · 정산은 DB(yuco-store 202612190010_ai_gallery.sql)가 정한다.
export const AI_GALLERY_BUCKET = 'ai-gallery';
export const AI_CAPTION_MAX = 60;
/** 한 장 크기(서버가 받는 한도). 브라우저에서 긴 변 1600 webp로 줄여 보낸다 */
export const AI_IMAGE_MAX = 4 * 1024 * 1024;
export const AI_VOTES = 3;
/** 월별 1~3등 발자국(2026-12-31 사용자 「500,300,200으로 보상 올려줘」, 전에는 300, 150, 100). DB ai_gallery_settle과 같은 값 */
export const AI_PRIZES = [500, 300, 200] as const;
export const AI_ENTRY_PAWS = 5;

export interface AiTheme { title: string; prompt: string; tip: string; face: boolean; /** 유코의 아지트와 연동하는 달의 프롬프트 코드(GAL-11). 있으면 올리는 곳은 아지트, 표는 결과물 좋아요 */ code: string | null }
export interface AiEntry { id: number; url: string; caption: string; mine: boolean; status: 'visible' | 'hidden'; voted: boolean; reported: boolean; votes: number | null; reports: number | null;
  /** 아지트에서 온 결과물(GAL-11). 스튜디오에서 바로 낸 작품은 null */ post: { path: string; author: string; comments: number } | null;
  comments: number }
/** 작품 댓글(GAL-14). 번호는 마을 댓글이면 숫자, 아지트 결과물 댓글이면 uuid라 글자로 다룬다 */
export interface AiComment { id: string; body: string; author: string; mine: boolean; hidden: boolean; reported: boolean; at: string }
export interface AiRank { rank: number; votes: number; nickname: string | null; url: string | null; caption: string; mine: boolean }
export interface AiGalleryState {
  week: string; phase: 'entry' | 'vote'; admin: boolean; theme: AiTheme | null; votesLeft: number;
  entries: AiEntry[]; last: { week: string; title: string | null; ranks: AiRank[] } | null;
}
