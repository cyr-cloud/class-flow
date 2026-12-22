// 크리에이터 스튜디오 「내 채널」(GAME-236 · 238, 2026-12-19). 브라우저 · 서버가 같이 쓰는 값.
// 구독자 계산 · 권한 · 신고는 DB(yuco-store 202612190050 · 0060)가 정한다.
export const CHANNEL_BUCKET = 'channel-photo';
export const CHANNEL_NAME_MAX = 20;
/** 사진 한 장 크기(서버가 받는 한도). 브라우저에서 긴 변 1600 webp로 줄여 보낸다 */
export const CHANNEL_PHOTO_MAX = 2 * 1024 * 1024;

/** 남에게 보이는 채널 한 줄. name · photo가 없으면 닉네임 · 기본 그림으로 보인다(신고로 숨겨져도 같다) */
export interface ChannelView { key: string; name: string | null; photo: string | null; nickname: string; subs: number; followers: number; subscribed: boolean; mine: boolean; rank?: number }
/** 채널 게시글 · 댓글(GAME-262, DB channel_page). 사진은 서명 주소로 바뀌어 온다 */
export const POST_MAX = 200, COMMENT_MAX = 100;
export interface ChannelComment { id: number; body: string | null; hidden: boolean; at: string; nickname: string; mine: boolean; reported: boolean }
export interface ChannelPost { id: number; body: string; photo: string | null; at: string; hidden: boolean; reports: number | null; likes: number; liked: boolean; reported: boolean; myComments: number; comments: ChannelComment[] }
export interface ChannelPage { channel: ChannelView; admin: boolean; posts: ChannelPost[] }
export interface ChannelParts { posts?: number; likes?: number; comments?: number; mission: number; edit: number; booth?: number; interview?: number; manager?: number; gallery: number; rank: number; fans: number; solved: number; entries: number; votes: number; wins: number; followers: number }
export interface ChannelState {
  me: ChannelView & { hiddenByReports: boolean; realName: string | null; realPhoto: string | null };
  subs: number; parts: ChannelParts; month: string; monthSubs: number; rank: number | null; total: number;
  fans: { nickname: string; at: string }[]; top: ChannelView[];
}

/** 1234 → 1.2천, 12345 → 1.2만 */
export const subsText = (n: number) => n >= 10000 ? `${Math.floor(n / 1000) / 10}만` : n >= 1000 ? `${Math.floor(n / 100) / 10}천` : `${n}`;
/** 보일 채널 이름 */
export const channelTitle = (c: Pick<ChannelView, 'name' | 'nickname'>) => c.name || `${c.nickname}의 채널`;
