// 마을 사진 갤러리 (GAME-93, 2026-12-05 사용자 「마을 갤러리 만들어」). 브라우저·서버가 같이 쓰는 값.
// 저장·권한은 DB(village_photos · village-photos 보관함, yuco-store 202612050001)가 정한다.
export const PHOTO_BUCKET = 'village-photos';
/** 한 장 크기(서버가 받는 한도). 브라우저에서 긴 변 1600 webp로 줄여 보낸다 */
export const PHOTO_MAX = 4 * 1024 * 1024;
export const CAPTION_MAX = 60;
/** 하루 올리기(DB와 같아야 한다) · 신고 몇 번이면 숨기나 */
export const PHOTO_DAILY = 10;
export const PHOTO_HIDE_AT = 3;
export const PHOTO_PLACES = ['village', 'office', 'medieval', 'fantasy'] as const;
export type PhotoPlace = (typeof PHOTO_PLACES)[number];
export const isPhotoPlace = (v: unknown): v is PhotoPlace => typeof v === 'string' && (PHOTO_PLACES as readonly string[]).includes(v);
export const PLACE_NAME: Record<PhotoPlace, string> = { village: '마을 광장', office: '오피스', medieval: '중세 왕국', fantasy: '판타지 모험대' };
export const PHOTO_REASONS = { spam: '도배와 광고', abuse: '욕설과 괴롭힘', privacy: '개인정보와 초상', copyright: '저작권', other: '기타' } as const;
export type PhotoReason = keyof typeof PHOTO_REASONS;
export const isPhotoReason = (v: unknown): v is PhotoReason => typeof v === 'string' && v in PHOTO_REASONS;
export interface VillagePhoto { id: number; url: string; caption: string; place: PhotoPlace; nickname: string | null; mine: boolean; status: 'visible' | 'hidden'; reportCount: number; reported: boolean; createdAt: string; likes: number; liked: boolean; comments: number }
