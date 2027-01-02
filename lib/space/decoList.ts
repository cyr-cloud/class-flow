// 얼굴 꾸미기(GAME-244, 2026-12-22 사용자 「그냥 피부말고 얼굴 꾸미기로 가자」 · 「만들어 줘」).
// 스티커 · 점 · 수염 · 볼터치 · 모자 · 동물 귀를 사서(질문지 「모두 발자국」) 「내 모습」에서 언제든 붙이고 옮긴다
// (사용자 「내 모습칸에서 언제든 바꿀수잇게 만들어」 · 「위치는 사용자가 배치하도록 하고」).
// 위치는 서 있는 그림의 두 눈 가운데를 0으로, 두 눈 사이 거리를 100으로 잰다. 그래서 캐릭터 · 옷 · 동작이 달라도 얼굴을 따라간다.
// 앞모습(서기 · 앞으로 걷기 · 앉기)에서 보이고 옆모습 · 집기 · 춤에서는 숨긴다(질문지 「서기 · 앞으로 걷기 · 앉기」). 뒷모습에서는 귀와 모자만 보인다(GAME-305).
// 값과 목록은 DB(yuco-store 202612220010_face_deco.sql deco_catalog)와 같아야 한다 — tests/deco.test.mjs가 맞춰 본다.

export type DecoGroup = 'sticker' | 'face' | 'blush' | 'prop' | 'head' | 'ear' | 'tail' | 'friend';
/** back: 캐릭터 그림 뒤(솟은 귀) · front: 앞 · blend: 피부에 섞어 칠하기(은은한 볼터치) */
export type DecoLayer = 'back' | 'front' | 'blend';
export interface DecoItem { id: string; name: string; group: DecoGroup; price: number; layer: DecoLayer; /** 처음 붙일 자리: 눈 가운데 기준(눈 사이 = 100) */ x: number; y: number; s: number }
export interface DecoPlaced { id: string; x: number; y: number; s: number; r: number }

const S = 10, P = 20, H = 30; // 질문지 「모두 발자국」: 얼굴에 붙이는 것 10, 머리 위(모자 · 귀) 30
const sticker = (id: string, name: string, x = 75, y = 45, s = 35): DecoItem => ({ id, name, group: 'sticker', price: S, layer: 'front', x, y, s });
const face = (id: string, name: string, x: number, y: number, s: number): DecoItem => ({ id, name, group: 'face', price: S, layer: 'front', x, y, s });
/** 얼굴에 붙는 기본 높이는 26 · 51번 등 24명 얼굴에 얹어 보고 정했다(2026-12-30 사용자 「콧수염이 왜 턱에 있어」): 코 20~24, 콧수염 34, 턱 58. 이미 붙여 저장한 것은 그대로 */
/** 안경 · 얼굴 소품(2026-12-23 사용자 「고양이수염, 안경, 뱅글뱅글 안경, 선글라스 등 다양한건 추가」, 질문지 「새 탭, 20발자국」) */
const prop = (id: string, name: string, x: number, y: number, s: number): DecoItem => ({ id, name, group: 'prop', price: P, layer: 'front', x, y, s });
const blush = (id: string, name: string): DecoItem => ({ id, name, group: 'blush', price: S, layer: 'blend', x: -55, y: 32, s: 79 });
const head = (id: string, name: string, y = -165, s = 200, x = 0): DecoItem => ({ id, name, group: 'head', price: H, layer: 'front', x, y, s });
const ear = (id: string, name: string, layer: DecoLayer = 'back', y = -150, s = 260): DecoItem => ({ id, name, group: 'ear', price: H, layer, x: 0, y, s });

/** 꼬리(GAME-361, 2027-01-02 사용자 「학생이 꼬리 같은 꾸미기 아이템도 제안했어」): 얼굴이 아니라 몸에 달아서, 눈 대신 모두에게 같은 자리(decoEyes BODY_EYES)를 기준으로 잰다 */
const tail = (id: string, name: string, x: number, y: number, s: number): DecoItem => ({ id, name, group: 'tail', price: H, layer: 'back', x, y, s });

export const DECO_ITEMS: readonly DecoItem[] = [
  sticker('star', '별'), sticker('heart', '하트'), sticker('sparkle', '반짝이'), sticker('note', '음표'),
  sticker('blush', '동그란 볼'), sticker('freckles', '주근깨'), sticker('bandaid', '반창고', 75, 45, 50), sticker('tear', '눈물', 25, 40, 25),
  sticker('flower', '꽃'), sticker('moon', '달'), sticker('bolt', '번개'), sticker('rainbow', '무지개', 75, 45, 50),
  sticker('swirl', '크레용 소용돌이'), sticker('smiley', '웃는 얼굴 낙서'), sticker('whisker', '고양이 수염 낙서', 95, 55, 45), sticker('heart-crayon', '크레용 하트'),
  sticker('pixel-star', '도트 별'), sticker('watercolor', '수채화 꽃'), sticker('cloud', '구름 낙서'), sticker('holo', '홀로그램'),
  sticker('txt-choigo', '최고', 0, -110, 110), sticker('txt-kk', 'ㅋㅋ', 0, -110, 110), sticker('txt-wow', 'WOW!', 0, -110, 120), sticker('txt-100', '100점', 0, -110, 110),
  face('mole', '점', 45, 34, 12), face('mole-sm', '작은 점', 45, 34, 12), face('mole-xs', '아주 작은 점', 45, 34, 12), face('mole-heart', '하트 점', 45, 34, 18), face('mole-hair', '털 난 점', 50, 34, 22), face('mole-3dots', '점 셋', 70, 34, 40),
  face('stache-curl', '꼬불 콧수염', 0, 34, 100), face('stache-walrus', '덥수룩 콧수염', 0, 36, 100), face('stache-pencil', '얇은 콧수염', 0, 32, 90),
  face('stache-doodle', '낙서 콧수염', 0, 34, 100), face('stache-pink', '분홍 콧수염', 0, 34, 100), face('goatee', '염소수염', 0, 58, 42),
  // 2026-12-23 사용자 「빗금 볼은 왜 쌍으로 … 다 한쪽씩 통일성 잇게 해줘」: 쌍이던 것(눈썹 · 빗금 볼 · 은은한 볼터치)을 한쪽 그림으로 바꿈
  face('brows-angry', '마커 눈썹', -35, -42, 62), face('cheek-hatch', '빗금 볼', -57, 30, 78),
  blush('soft-pink', '은은한 볼터치 핑크'), blush('soft-coral', '은은한 볼터치 코랄'), blush('soft-peach', '은은한 볼터치 피치'),
  prop('glass-round', '동그란 안경', 0, 2, 220), prop('glass-square', '뿔테 안경', 0, 2, 225), prop('glass-swirl', '뱅글뱅글 안경', 0, 2, 225), prop('sunglass', '도트 선글라스', 0, 2, 225),
  prop('sunglass-heart', '하트 선글라스', 0, 2, 235), prop('sunglass-star', '별 선글라스', 0, 4, 235), prop('whisker-cat', '고양이 수염', -95, 32, 75), prop('face-cat', '고양이 코', 0, 24, 48),
  prop('face-dog', '강아지 코', 0, 28, 55), prop('face-bunny', '토끼 코와 앞니', 0, 34, 45), prop('face-pig', '돼지 코', 0, 24, 70), prop('face-bear', '곰 코', 0, 32, 85),
  prop('glass-groucho', '코주부 안경', 0, 14, 225), prop('monocle', '외알 안경', 55, 18, 110), prop('eyepatch', '안대', 45, 2, 200), prop('nose-clown', '광대 코', 0, 20, 45),
  prop('mask', '마스크', 0, 46, 200), prop('rose', '입에 문 장미', -25, 50, 120), prop('sweat', '땀 한 방울', 118, -35, 32), prop('anger', '화난 표시', 100, -90, 50),
  prop('darkcircle', '다크서클', -50, 22, 70), prop('tears', '반짝이는 눈물', -52, 32, 36), prop('snot', '콧물', 8, 34, 20), prop('zzz', '졸린 Zzz', 85, -100, 80),
  head('hat-crown', '왕관', -175, 150), head('hat-tiara', '티아라', -170, 180), head('hat-party', '고깔모자', -200, 110), head('hat-frog', '개구리 모자', -140, 250),
  head('hat-chick', '병아리 모자', -140, 250), head('hat-flower', '화관', -150, 240), head('hat-top', '실크햇', -190, 150), head('hat-cap', '야구모자', -135, 250),
  head('hat-bow', '리본', -175, 150), head('mask-fox', '여우 가면', -105, 150, 92), head('pin-lantern', '청사초롱 머리 장식', -52, 92, 108), head('hat-candy', '솜사탕 모자', -132, 262), head('hat-crown-doodle', '낙서 왕관', -175, 170),
  // 골목 가게 단골 도장으로만 받는다(GAME-360). DB golmok_stamp_deco와 같다
  head('gm-baker', '제빵사 모자', -175, 215), head('gm-beret', '라떼 베레모', -138, 255), head('gm-wreath', '꽃집 화관', -125, 275), head('gm-book', '책 지붕 모자', -165, 235),
  head('gm-pot', '뚝배기 모자', -195, 200), head('gm-goggles', '정비 고글', -85, 265), head('gm-sleuth', '탐정 모자', -120, 285), head('gm-jigsaw', '퍼즐 머리띠', -150, 235),
  // 단골 도장 두 번째 판에서 받는다. DB golmok_stamp_tail과 같다
  tail('gm-tail-cat', '치즈냥 꼬리', 80, 164, 128), tail('gm-tail-shiba', '시바 꼬리', 74, 174, 112), tail('gm-tail-bunny', '토끼 꼬리', 72, 196, 86), tail('gm-tail-fox', '여우 꼬리', 82, 164, 122),
  tail('gm-tail-raccoon', '너구리 꼬리', 80, 166, 124), tail('gm-tail-dino', '공룡 꼬리', 86, 170, 128), tail('gm-tail-squirrel', '다람쥐 꼬리', 84, 162, 130), tail('gm-tail-dragon', '푸른 용 꼬리', 90, 160, 146),
  ear('ear-cat', '고양이 귀'), ear('ear-puppy', '강아지 귀', 'front', -60, 320), ear('ear-puppy-spot', '점박이 강아지 귀', 'front', -60, 320), ear('ear-bear', '곰 귀'),
  ear('ear-fox', '여우 귀'), ear('ear-bunny', '토끼 귀', 'back', -190, 230), ear('ear-mouse', '쥐 귀'), ear('ear-panda', '판다 귀'),
  ear('ear-tiger', '호랑이 귀'), ear('ear-tabby', '줄무늬 고양이 귀'),
];
/** 팔지 않고 골목 도장으로만 받는 것 */
export const isStampDeco = (id: string) => id.startsWith('gm-');
/** 팔지 않는 것: 전설 스킬에 걸렸을 때만 잠깐 보인다(GAME-326) */
const FX_ITEMS: readonly DecoItem[] = [prop('fx-x', 'X 눈', 0, 0, 80), prop('fx-soot', '검댕', 0, 26, 190), head('fx-burnt', '탄 머리', -150, 225), head('fx-propeller', '프로펠러 모자', -150, 210)];
const BY_ID = new Map([...DECO_ITEMS, ...FX_ITEMS].map((d) => [d.id, d]));

// 친구 스티커(GAME-245): 학생이 그려 올린 스티커. id는 'u' + 번호(DB deco_user_items), 그림은 공개 보관함 deco-user/u<번호>.webp.
// 이름 · 값은 상점 목록(deco_market)에서 알게 되면 registerFriendDecos로 채운다. 모르는 동안은 「친구 스티커」로 보인다
export const FRIEND_RE = /^u[0-9]{1,12}$/;
export const isFriendDeco = (id: string) => FRIEND_RE.test(id);
export const FRIEND_PRICES = [10, 20, 50] as const;
const friendNames = new Map<string, { name: string; price: number }>();
export function registerFriendDecos(list: readonly { id: string; name: string; price: number }[]) {
  for (const d of list) if (isFriendDeco(d.id)) friendNames.set(d.id, { name: d.name, price: d.price });
}
const friendItem = (id: string): DecoItem => ({ id, name: friendNames.get(id)?.name ?? '친구 스티커', group: 'friend', price: friendNames.get(id)?.price ?? 0, layer: 'front', x: 75, y: 45, s: 45 });
export const decoItem = (id: string): DecoItem | undefined => BY_ID.get(id) ?? (isFriendDeco(id) ? friendItem(id) : undefined);
const SUPABASE = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
export const FRIEND_BUCKET = 'deco-user';
export const decoImage = (id: string) => (isFriendDeco(id) ? `${SUPABASE}/storage/v1/object/public/${FRIEND_BUCKET}/${id}.webp` : `/space/deco/${id}.webp`);
/** 뒷모습(2026-12-29 사용자 「뒷모습은 있음 좋을거같아 귀나 모자 같은거」, GAME-305): 귀와 모자만 보인다.
 *  귓속 · 얼굴 · 챙처럼 앞에서만 보이는 부분이 있는 것은 뒷면 그림을 따로 쓰고, 나머지는 같은 그림을 뒤집는다. 뒤에서 안 보이는 것은 null */
export const DECO_BACK_DRAWN: readonly string[] = ['ear-cat', 'ear-bear', 'ear-fox', 'ear-bunny', 'ear-mouse', 'ear-tiger', 'ear-tabby', 'hat-frog', 'hat-chick', 'hat-cap', 'hat-crown', 'gm-baker', 'gm-goggles'];
export const decoBackImage = (id: string): string | null => {
  const g = BY_ID.get(id)?.group;
  return g !== 'head' && g !== 'ear' && g !== 'tail' ? null : DECO_BACK_DRAWN.includes(id) ? `/space/deco/back/${id}.webp` : decoImage(id);
};
export const DECO_GROUPS: readonly { id: DecoGroup; name: string }[] = [
  { id: 'sticker', name: '스티커' }, { id: 'face', name: '점, 수염' }, { id: 'blush', name: '볼터치' }, { id: 'prop', name: '안경, 얼굴 소품' }, { id: 'head', name: '모자, 왕관' }, { id: 'ear', name: '동물 귀' }, { id: 'tail', name: '꼬리' }, { id: 'friend', name: '친구 스티커' },
];

/** 한 번에 붙일 수 있는 수. 마을 서버(chat-server/space.mjs DECO_RE)와 DB(wear_deco)도 같은 수로 막는다 */
export const DECO_MAX = 8;
export const DECO_LIMIT = { x: 400, y: 400, sMin: 10, sMax: 600, r: 180 } as const;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));

/** 입장권 · 마을 서버 · DB에 싣는 글자: `id:x:y:s:r`를 쉼표로 잇는다 */
export function encodeDeco(list: readonly DecoPlaced[]): string {
  return list.slice(0, DECO_MAX).filter((d) => !!decoItem(d.id))
    .map((d) => [d.id, clamp(d.x, -DECO_LIMIT.x, DECO_LIMIT.x), clamp(d.y, -DECO_LIMIT.y, DECO_LIMIT.y), clamp(d.s, DECO_LIMIT.sMin, DECO_LIMIT.sMax), clamp(d.r, -DECO_LIMIT.r, DECO_LIMIT.r)].join(':')).join(',');
}

/** 모르는 꾸미기 · 깨진 값은 건너뛴다(다른 사람 화면이 깨지지 않게) */
export function decodeDeco(text: unknown): DecoPlaced[] {
  if (typeof text !== 'string' || !text || text.length > 400) return [];
  const out: DecoPlaced[] = [];
  for (const part of text.split(',').slice(0, DECO_MAX)) {
    const m = /^([a-z0-9-]{1,24}):(-?\d{1,3}):(-?\d{1,3}):(\d{1,3}):(-?\d{1,3})$/.exec(part);
    if (!m || !decoItem(m[1])) continue;
    const [x, y, s, r] = [m[2], m[3], m[4], m[5]].map(Number);
    if (Math.abs(x) > DECO_LIMIT.x || Math.abs(y) > DECO_LIMIT.y || s < DECO_LIMIT.sMin || s > DECO_LIMIT.sMax || Math.abs(r) > DECO_LIMIT.r) continue;
    out.push({ id: m[1], x, y, s, r });
  }
  return out;
}

/** 머리 윗선의 가운데 값(캐릭터 · 의상 201장). 이만큼 높은 머리에서는 목록에 적힌 자리 그대로 붙는다 */
const HEAD_MID = { ear: 108, head: 142 } as const;
/** 푹 눌러쓰는 모자는 이마를 따라야 해서 머리 높이를 조금만 따른다 */
const SNUG: readonly string[] = ['hat-frog', 'hat-chick', 'hat-cap', 'hat-candy', 'mask-fox', 'pin-lantern', 'fx-burnt', 'fx-propeller', 'gm-beret', 'gm-goggles', 'gm-sleuth'];
/** 귀 · 모자를 그 캐릭터의 머리 윗선에 맞춰 올리고 내리는 양(눈 사이 = 100, 아래가 +). GAME-310 */
export function headLift(id: string, top: { ear?: number; head?: number }): number {
  const g = BY_ID.get(id)?.group;
  if (g === 'ear' && top.ear) return (HEAD_MID.ear - top.ear) * (id.startsWith('ear-puppy') ? 0.5 : 1) + (id.startsWith('ear-puppy') ? 0 : 8);
  if (g === 'head' && top.head) return (HEAD_MID.head - top.head) * (SNUG.includes(id) ? 0.4 : 1);
  return 0;
}

export const placeNew = (item: DecoItem): DecoPlaced => ({ id: item.id, x: item.x, y: item.y, s: item.s, r: 0 });
