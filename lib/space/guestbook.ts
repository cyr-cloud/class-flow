// 마을 방명록 · 좋아요 · 댓글 (GAME-210, 2026-12-17 사용자 「방명록 같은거도 하나 만들면 좋을듯, 갤러리랑 방명록에는 서로 좋아요랑 댓글도 달수있도록」).
// 브라우저·서버가 같이 쓰는 값. 저장·권한·하루 한도는 DB(yuco-store 202612170050)가 정한다.
import { PHOTO_REASONS } from './photos';

export const GUEST_MAX = 100;
export const COMMENT_MAX = 100;
/** 하루(24시간) 한도. DB와 같아야 한다 */
export const GUEST_DAILY = 10;
export const COMMENT_DAILY = 30;
/** 좋아요·댓글이 붙는 곳: 사진관 사진 · 방명록 글 */
export const SOCIAL_KINDS = ['photo', 'guest'] as const;
export type SocialKind = (typeof SOCIAL_KINDS)[number];
/** 댓글만 붙는 곳까지: AI 갤러리 작품(GAL-14). 좋아요는 투표가 대신한다 */
export type CommentKind = SocialKind | 'aigallery';
export const isSocialKind = (v: unknown): v is SocialKind => v === 'photo' || v === 'guest';
/** 신고 이유는 사진과 같다 */
export const TEXT_REASONS = PHOTO_REASONS;

export interface GuestEntry { id: number; body: string; nickname: string | null; mine: boolean; status: 'visible' | 'hidden'; reportCount: number; reported: boolean; createdAt: string; likes: number; liked: boolean; comments: number }
export interface VillageComment { id: number; body: string; nickname: string | null; mine: boolean; status: 'visible' | 'hidden'; reportCount: number; reported: boolean; createdAt: string }
