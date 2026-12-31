// 캐릭터 컬렉션 (GAME-25). 지금은 관리자 미리보기라 보유 기록은 DB가 아니라 아래 목록이다.
// 학생에게 여는 v1.1b(GAME-06~08)에서 계정별 보유 기록으로 바꾼다.

export interface Character {
  id: number;
  col: string;
  g: string;
  name: string;
  age: string;
  job: string;
  mbti: string;
  say: string;
  story: string;
  how: string;
  odds: string;
  price: string;
}

/** 컬렉션. space는 그 컬렉션이 열리면 함께 열리는 마을 공간(GAME-73, 2026-12-02 사용자 요청: 컬렉션 하나 = 공간 하나) */
export const COLLECTIONS: { name: string; bg: string; space?: string; /** 존을 여는 시각. 그 전에는 openSpaces에 나오지 않는다 */ from?: string; /** 공개 전: 관리자에게만 보인다. 학생 명단, 그림 주소, 다음 컬렉션 안내에 나오지 않는다 */ hidden?: boolean }[] = [
  { name: '오피스', bg: 'office', space: 'office' },
  { name: '중세 왕국', bg: 'medieval', space: 'medieval' },
  // 판타지 모험대 존 공개(2026-12-14 사용자 「판타지존도 중세왕국 기본캐릭 다 열거나 판타지존 캐릭터 하나라도 얻은경우에만 가능」): 다른 존과 같은 규칙(openCollections)
  { name: '판타지 모험대', bg: 'fantasy', space: 'fantasy' },
  // 크리에이터 스튜디오 공개(2026-12-22 사용자 「이제 오픈해, 판타지 모험대 기본캐 다 모은 사람들한테」): 다른 존과 같은 규칙(openCollections)
  { name: '크리에이터 스튜디오', bg: 'creator', space: 'creator' },
  // 골목 마을 공개(2026-12-23 사용자 「원래 조건을 갖춘 학생만」 「그래도 원래 조건으로」): 다른 존과 같은 규칙. 첫 야시장이 열리는 때부터. DB golmok_open_for_me와 같아야 한다
  { name: '골목 마을', bg: 'village', space: 'golmok', from: '2026-12-25T18:00:00+09:00' },
  { name: '우주 연구소', bg: 'space' },
  // 조선 시대(GAME-317, 2026-12-30): 마을 존과 소개 영상이 생길 때까지 관리자만 본다. 공개할 때 hidden을 지운다
  { name: '조선 시대', bg: 'joseon', hidden: true },
  { name: '마스터', bg: 'master' },
  /** 한 사람만을 위한 고유 아바타(97 유코, 101 테리). 2026-12-02 사용자 요청으로 마스터에서 분리. 가진 사람에게만 열린다 */
  { name: '유니크', bg: 'unique' },
];

export const GRADES = ['유니크', '마스터', '전설', '희귀', '기본'];

/** 조선 시대 16명(GAME-317). 번호가 101 뒤로 이어진다 */
export const JOSEON_IDS = Array.from({ length: 16 }, (_, i) => i + 102);
/** 공개 전이라 관리자에게만 보이는 캐릭터 */
export const HIDDEN_IDS = JOSEON_IDS;
/** 관리자 미리보기는 100명 모두(2026-12-01 사용자 요청)와 공개 전 캐릭터를 보여 준다 */
export const PREVIEW_OWNED = [...Array.from({ length: 100 }, (_, i) => i + 1), ...HIDDEN_IDS];

const number3 = (id: number) => String(id).padStart(3, '0');
/** 서 있는 그림(발이 가운데). 그림을 바꾸면 폴더 이름을 바꿔 예전 그림이 남아 보이지 않게 한다 */
export const imagePath = (id: number) => `c2/${number3(id)}.webp`;
/** 집어 들었을 때 움직이는 그림(머리 위가 기준) */
export const heldPath = (id: number) => `h/${number3(id)}.webp`;
/** 오른쪽으로 걷는 그림. 왼쪽은 뒤집어 쓴다 (GAME-27) */
export const walkPath = (id: number) => `w/${number3(id)}.webp`;
/** 오피스 16명. 앞·뒤 걷기 그림이 있다 */
export const OFFICE_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
/** 중세 왕국 16명 */
export const MEDIEVAL_IDS = [17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
/** 판타지 모험대 16명 */
export const FANTASY_IDS = [33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48];
/** 카드 영상이 있는 캐릭터 (GAME-30). 17~32 중세 왕국은 2026-12-02, 33~48 판타지 모험대(말하는 버전)는 2026-12-05 추가 */
/** 크리에이터 스튜디오 16명(아직 공개 전). 앞·뒤·앉기·바닥·춤 그림은 2026-12-15 GAME-186에서 연결 */
export const CREATOR_IDS = [49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64];
/** 크리에이터 16명 말하는 영상(2026-12-20 CHAR-VID-03, 55 하람 · 60 마루 · 64 주아는 남자 디자인으로 다시 그린 뒤 같은 날 추가) */
/** 골목 마을 캐릭터(65~80). 소개 영상은 2026-12-24(CHAR-VID-04) */
export const GOLMOK_IDS = Array.from({ length: 16 }, (_, i) => i + 65);
export const VIDEO_IDS = [...OFFICE_IDS, ...MEDIEVAL_IDS, ...FANTASY_IDS, ...CREATOR_IDS, ...GOLMOK_IDS];
export const videoPath = (id: number) => `v2/${number3(id)}.mp4`;
export const bgPath = (bg: string) => `bg/${bg}.webp`;

/** 가입 첫 알 (GAME-29). 추첨은 DB open_signup_egg가 한다(시작 캐릭터 1~6번, 확률 각 1/6) */
export const EGG_FILES = { egg: 'egg/egg.webp', hatch: 'egg/hatch.webp' };
/** 앞·뒤로 걷는 그림이 있는 캐릭터(오피스 1~16, 중세 왕국 17~32, 유코, 테리). 없으면 옆으로 걷는다. 17~32 앉기·바닥·앞·뒤는 2026-12-03 연결(선물상자 후보에 넣으며) */
/** 주인이 정해진 마스터(GAME-76, 2026-12-02): 101 테리. 주인 말고는 명단에도 보이지 않는다(DB owner_characters가 막는다) */
export const OWNER_IDS = [101];
export const LAST_ID = 117;
/** 발자국으로 데려올 수 있는 마지막 번호(GAME-139, 2026-12-09). 공개된 컬렉션만: 오피스 1~16 · 중세 왕국 17~32 · 판타지 모험대 33~48
 * (GAME-181, 2026-12-14 사용자 「중세 마을 열린 사람들은 판타지모험대 캐릭터도 할인마트에서 살수있도록해」 — 판타지는 중세 왕국을 연 사람만, DB medieval_open_for_me).
 * DB character_sale(202612090003_buy_character.sql)과 같아야 한다. 값은 카드의 price(기본 200 · 희귀 500 · 전설 1500)와 같다 */
export const SALE_LAST = 48;
/** 중세 왕국을 연 사람에게만 파는 번호(판타지 모험대). DB spirit_market_purchase와 같아야 한다 */
export const saleNeedsMedieval = (id: number) => id >= 33 && id <= 48;
/** 레벨로 받는 때(얻는 방법 글에서). 가입 알 6명은 Lv.2~6 */
export const levelText = (how: string): string | null => (how.startsWith('가입 알') ? 'Lv.2~6' : how.match(/Lv\.\d+/)?.[0] ?? null);
/** 레벨에 닿으면 실제로 주는 마지막 번호. DB claim_level_characters(202612070001)가 오피스 1~16만 준다(Lv.2~34).
 * 중세 왕국부터는 카드에 Lv.39 등이 적혀 있지만 아직 레벨로 주지 않으므로 상점에는 레벨을 쓰지 않는다 */
export const LEVEL_GIVEN_LAST = 32; // 2026-12-09 GAME-142 중세 왕국 17~32도 레벨만으로(「추가 보상 조건 지금 달성 못하니까 레벨만으로」)
export const forSale = (id: number) => Number.isInteger(id) && id >= 1 && id <= SALE_LAST;
// 판타지 모험대(33~48) 앞·뒤·앉기·바닥 그림은 12-02에 만들어 두고 올리지 않았다(2026-12-09 「앉기 상태인데 왜 이렇게 나와?」)
export const FRONT_BACK_IDS = [...OFFICE_IDS, ...MEDIEVAL_IDS, ...FANTASY_IDS, ...CREATOR_IDS, ...GOLMOK_IDS, ...JOSEON_IDS, 97, ...OWNER_IDS];
export const frontPath = (id: number) => `wf/${number3(id)}.webp`;
export const backPath = (id: number) => `wb/${number3(id)}.webp`;
/** 멈춘 뒷모습(GAME-163): 뒤로 걷기 4장 중 두 발이 땅에 붙은 장. 뒤로 걷다 멈추면 정면 대신 이 그림으로 선다. 의상은 job/backstand·<계절 의상>/backstand */
export const backStandPath = (id: number) => `bs/${number3(id)}.webp`;
/** 앉은 그림(눈 깜빡임)이 있는 캐릭터 (GAME-44). 없으면 서 있는 그림을 쓴다 */
export const SIT_IDS = FRONT_BACK_IDS;
export const sitPath = (id: number) => `sit/${number3(id)}.webp`;
/** 바닥에 앉은 그림(돗자리, 자리가 없는 곳) */
export const floorPath = (id: number) => `floor/${number3(id)}.webp`;
/** 춤(마을 7번, GAME-160): 성격별 4박자 움직이는 webp. 오피스·중세·판타지 1~48, 크리에이터 스튜디오 49~64(2026-12-15), 골목 마을 65~80(2026-12-29)과 유코·테리. 의상은 job/dance·<계절 의상>/dance */
export const DANCE_IDS = [...Array.from({ length: 48 }, (_, i) => i + 1), ...CREATOR_IDS, ...GOLMOK_IDS, ...JOSEON_IDS, 97, 101];
export const dancePath = (id: number) => `dance/${number3(id)}.webp`;
/** 스킬 동작을 따로 그린 캐릭터(GAME-326, 2026-12-30 사용자 「설화 동작을 별도로 만드는게 좋지 않아?」): 네 장면을 가로로 이은 그림. 뒤는 그 캐릭터가 가진 옷(''는 기본 옷) */
export const SKILL_POSES: Readonly<Record<number, readonly string[]>> = { 41: ['', 'job'], 42: ['', 'job'], 43: ['', 'job'], 44: ['', 'job'], 45: ['', 'job'], 57: ['', 'job'], 58: ['', 'job'], 59: ['', 'job'], 60: ['', 'job'], 61: ['', 'job'], 73: ['', 'job'], 74: ['', 'job'], 75: ['', 'job'], 76: ['', 'job'], 77: ['', 'job'], 89: ['', 'job'], 90: ['', 'job'], 91: ['', 'job'], 92: ['', 'job'], 93: ['', 'job'], 110: ['', 'job'], 111: ['', 'job'], 112: ['', 'job'], 113: ['', 'job'], 114: ['', 'job'], 9: ['', 'job', 'sheep2027'], 10: ['', 'job'], 11: ['', 'job', 'sheep2027'], 12: ['', 'job'], 13: ['', 'job', 'sheep2027'], 25: ['', 'job', 'newyear2027'], 26: ['', 'job', 'sheep2027'], 27: ['', 'job'], 28: ['', 'job'], 29: ['', 'job'], 14: ['', 'job'], 15: ['', 'job'], 16: ['', 'job'], 30: ['', 'job'], 31: ['', 'job', 'sheep2027'], 32: ['', 'job', 'nightmarket2026'], 46: ['', 'job', 'newyear2027'], 47: ['', 'job'], 48: ['', 'job'], 62: ['', 'job'], 63: ['', 'job'], 64: ['', 'job'], 78: ['', 'job'], 79: ['', 'job'], 80: ['', 'job'], 94: ['', 'job'], 95: ['', 'job'], 96: ['', 'job'], 97: ['', 'job', 'xmas2026', 'sheep2027'], 101: ['', 'xmas2026', 'sheep2027'], 115: ['', 'job'], 116: ['', 'job'], 117: ['', 'job'] };
export const skillPath = (id: number, costume = '') => `${costume ? `${costume}/` : ''}skill/${number3(id)}.webp`;
/** 유코. 강사(관리자)만 쓰고 학생은 얻지 못한다 */
export const STAFF_ID = 97;
/** 크리스마스 의상이 있는 캐릭터 */
/** 101 테리: 유코와 커플룩(2026-12-02 사용자 요청). 주인에게만 의상이 주어진다 */
export const XMAS_IDS = [1, 2, 3, 4, 5, 6, STAFF_ID, ...OWNER_IDS];

/** 크리스마스 의상 (GAME-28). 걷기·집기가 아직 없으면 서 있는 그림을 쓴다 */
export const XMAS = 'xmas2026';
/** 붉은 양 의상 (GAME-108, 2026-12-07 사용자 「1월 이벤트 의상은 붉은 양의 해니까 붉은 양 의상」): 2027 정미년.
 *  1월(한국 시간)에 첫 알을 연 회원에게 그 캐릭터의 붉은 양 의상을 쪽지로 준다. 1월 가입 알은 오피스 기본 8명(1~8) 중에서 나온다 */
export const SHEEP = 'sheep2027';
/** 붉은 양 의상 그림: 오피스 기본 8명 + 유코(97)·테리(101) 커플룩(2026-12-07 사용자 「유코랑 테리까지 포함해서 10명 만들어」). 1월 첫 알 쪽지는 1~8만(DB sheep2027_mine) */
export const SHEEP_IDS = [1, 2, 3, 4, 5, 6, 7, 8, STAFF_ID, ...OWNER_IDS];
/** 2026-12 의상 인기투표에서 표를 받은 캐릭터(GAME-205, 2026-12-16 사용자 「전부다 만들어도될거같아」): 9 이현 · 11 토리 · 13 현 · 19 대시 · 22 유안 · 26 별이 · 31 루네.
 *  14 태오도 1표를 받았지만 시안을 보고 만들지 않기로 했다(같은 날 사용자 「태오는 안 만드는걸로」).
 *  2027-01-01부터 발자국 상점에서 판다(DB costume_releases 202612160010과 같아야 한다). 투표한 사람은 쪽지(SHEEP_VOTE)로 받는다.
 *  오피스 기본 8명(1~8)도 같은 날부터 상점에서 판다(같은 날 사용자 「같이 팔기」: 이미 그 캐릭터를 가진 회원은 첫 알 쪽지를 못 받으므로) */
export const SHEEP_VOTE_IDS = [9, 11, 13, 19, 22, 26, 31];
/** 붉은 양 의상을 입을 수 있는 캐릭터 모두 */
export const SHEEP_ALL_IDS = [...SHEEP_IDS, ...SHEEP_VOTE_IDS];
/** 계절 의상 그림: 폴더 이름이 의상 이름(xmas2026/stand/001.webp) */
export type Motion = 'stand' | 'walk' | 'held' | 'front' | 'back' | 'backstand' | 'sit' | 'floor' | 'dance';
export const MOTIONS: readonly Motion[] = ['stand', 'walk', 'held', 'front', 'back', 'backstand', 'sit', 'floor', 'dance'];
export const seasonPath = (costume: string, id: number, motion: Motion) => `${costume}/${motion}/${number3(id)}.webp`;
/** 계절 의상 묶음: 의상 이름 · 입을 수 있는 캐릭터 · 마을 모습 값 끝 글자 · 공개 시각(from).
 *  from 전에는 그림 주소를 아예 만들지 않아 옷장·마을·강의 화면 어디에도 보이지 않는다(관리자 포함).
 *  붉은 양은 2026-12-07 사용자 「잠옷 같은 경우는 1월에 공개해야해, 그전엔 절대 비공개!」 */
export const SHEEP_FROM = '2027-01-01T00:00:00+09:00';
/** 네온 야시장 의상(GAME-279, 2026-12-23 사용자 「반값 옷인데 랜덤 캐릭터의 새로운 옷으로」): 무작위로 뽑은 3 이든 · 32 스텔라 · 56 정우. 옷에 맞춰 머리 모양도 다르다.
 *  첫 야시장(2026-12-25 저녁 6시)부터 팔고, 그 전에는 그림 주소를 만들지 않는다. DB costume_releases 202612250010과 같아야 한다 */
export const NIGHT = 'nightmarket2026';
export const NIGHT_IDS = [3, 32, 56];
export const NIGHT_FROM = '2026-12-25T18:00:00+09:00';
/** 새해 야시장 의상(GAME-294, 2026-12-28 사용자 「이번주 금토일 야시장에 팔 의상 만들어봐」): 새해 불꽃놀이 밤. 1~48번에서 똑같은 확률로 뽑은 1 소담 · 25 가온 · 46 카이.
 *  2027-01-01 저녁 6시부터. DB costume_releases 202612280010과 같아야 한다 */
export const FIRE = 'newyear2027';
export const FIRE_IDS = [1, 25, 46];
export const FIRE_FROM = '2027-01-01T18:00:00+09:00';
export const SEASONS: { costume: string; ids: number[]; mark: string; from?: string }[] = [
  { costume: XMAS, ids: XMAS_IDS, mark: 'x' },
  { costume: SHEEP, ids: SHEEP_ALL_IDS, mark: 's', from: SHEEP_FROM },
  { costume: NIGHT, ids: NIGHT_IDS, mark: 'n', from: NIGHT_FROM },
  { costume: FIRE, ids: FIRE_IDS, mark: 'f', from: FIRE_FROM },
];
/** 지금 공개된 계절 의상만 */
export const liveSeasons = (now = Date.now()) => SEASONS.filter((s) => !s.from || now >= Date.parse(s.from));
/** 직업 의상 (GAME-35). 아직 학생에게 주지 않는다. 동작 그림이 없으면 서 있는 그림을 쓴다 */
export const JOB = 'job';
/** 1~100 모두 직업 의상 7동작 그림이 있다(17~96은 2026-12-02 연결, GAME-35). 101 테리는 기본 옷이 직업 옷이라 없다 */
export const JOB_IDS = [...Array.from({ length: 100 }, (_, i) => i + 1), ...JOSEON_IDS];
export const jobPath = (id: number, motion: Motion = 'stand') => `job/${motion}/${number3(id)}.webp`;
/** 마을에서 모습 하나를 가리키는 값: "4" 기본, "4x" 크리스마스, "4j" 직업 의상 */
export const lookKey = (char: number, costume: string) => {
  const season = SEASONS.find((s) => s.costume === costume && s.ids.includes(char));
  return `${char}${season ? season.mark : costume === JOB && JOB_IDS.includes(char) ? 'j' : ''}`;
};
/** 모습 값이 맞는 모양인가(마을 · 강의가 같이 쓴다). 계절 의상을 더하면 글자도 저절로 는다 */
export const isLookKey = (key: unknown): key is string => typeof key === 'string' && new RegExp(`^([1-9]\\d?|10\\d|11[0-7])[j${SEASONS.map((s) => s.mark).join('')}]?$`).test(key);
/** 마을 모습 값에서 입은 계절 의상 이름(없으면 null) */
export const seasonOfKey = (key: string) => SEASONS.find((s) => key.endsWith(s.mark))?.costume ?? null;
/** 아직 공개하지 않은 모습인가: 공개 전 계절 의상이거나 공개 전 캐릭터(조선 시대) */
export const unreleasedKey = (key: string) => {
  const c = seasonOfKey(key);
  return HIDDEN_IDS.includes(Number.parseInt(key, 10)) || (!!c && !liveSeasons().some((s) => s.costume === c));
};
/** 대표 캐릭터와 입은 의상으로 지금 보이는 모습 값을 모은다. 대표가 아닌 캐릭터의 의상은 세지 않고, 입은 옷이 없으면 기본 옷이다 */
export const wornKeys = (avatars: { user_id: string; character_id: number }[], worn: { user_id: string; character_id: number; costume: string }[]) =>
  new Set(avatars.map((a) => lookKey(a.character_id, worn.find((w) => w.user_id === a.user_id && w.character_id === a.character_id)?.costume ?? '')));
/** 옷장에 보일 의상 묶음 (GAME-33) */
export const COSTUMES: Record<string, { name: string; icon: string; how: string }> = {
  [XMAS]: { name: '크리스마스', icon: '🎄', how: '발자국 상점, 선물상자' },
  [JOB]: { name: '직업 의상', icon: '💼', how: '발자국 상점에서 사요' },
  [SHEEP]: { name: '붉은 양', icon: '🐑', how: '1월 첫 알 쪽지, 발자국 상점' },
  [NIGHT]: { name: '네온 야시장', icon: '🏮', how: '골목 야시장, 발자국 상점' },
  [FIRE]: { name: '새해 불꽃놀이', icon: '🎆', how: '골목 야시장, 발자국 상점' },
};
/** 의상 인기투표 선물 쪽지(GAME-205): 투표한 캐릭터의 붉은 양 의상. 알림 키이고, 의상 이름은 SHEEP이다 */
export const SHEEP_VOTE = 'sheepvote2027';
/** 유코 강사의 쪽지(GAME-28 크리스마스 · GAME-108 붉은 양 · GAME-205 투표 선물). key = 알림 키, rpc = 쪽지를 여는 DB 함수.
 *  costume: 선물 의상 이름(없으면 키와 같다). to·hello: 편지 첫머리(없으면 첫 알 쪽지 글) */
export const LETTERS: Record<string, { rpc: string; month: string; gift: string; marks: string[]; costume?: string; to?: string; hello?: string }> = {
  xmas2026: { rpc: 'open_xmas_letter', month: '12월에 와 준 게 고마워서', gift: '크리스마스 의상', marks: ['❄️', '✨', '⭐', '❄️', '✨', '❄️', '⭐', '✨'] },
  [SHEEP]: { rpc: 'open_sheep_letter', month: '새해 첫 달에 와 준 게 고마워서', gift: '붉은 양 의상', marks: ['🧧', '✨', '🐑', '🧧', '✨', '⭐', '🐑', '✨'] },
  [SHEEP_VOTE]: { rpc: 'open_sheep_vote_letter', costume: SHEEP, to: '의상 인기투표에 참여해 준 당신에게', hello: '캐릭터에 투표해 줘서 고마워요.', month: '소중한 한 표가 고마워서',
    gift: '붉은 양 의상', marks: ['🧧', '✨', '🐑', '🧧', '✨', '⭐', '🐑', '✨'] },
};
export interface CostumeFile { id: number; costume: string; wearing: boolean; image: string; walk?: string; held?: string; /** 춤(GAME-161). 옷장에서 카드에 올리면 보인다 */ dance?: string; /** 관리자 미리보기: 받지 않은 옷이라 저장하지 않는다 */ preview?: boolean; /** 아직 얻지 못한 옷: 그림자로만 보인다 */ locked?: boolean }
export const costumePath = (id: number, motion: Motion) => seasonPath(XMAS, id, motion);

/** 처음부터 보이는 컬렉션 */
export const FIRST_COLLECTION = '오피스';

/** 차례대로 열리는 컬렉션(마스터·유니크는 따로 얻는다) */
const CHAIN = () => COLLECTIONS.filter((c) => c.name !== '마스터' && c.name !== '유니크' && !c.hidden).map((c) => c.name);

/** 그 컬렉션의 기본 등급 캐릭터를 몇 명 모았는지 */
export function basicProgress(roster: Character[], owned: readonly number[], col: string): { have: number; total: number } {
  const basic = roster.filter((c) => c.col === col && c.g === '기본');
  return { have: basic.filter((c) => owned.includes(c.id)).length, total: basic.length };
}

/** 열린 컬렉션 이름. 첫 컬렉션, 한 명이라도 모은 컬렉션,
 *  그리고 바로 앞 컬렉션의 기본 캐릭터를 모두 모으면 다음 컬렉션(2026-12-04 「오피스 기본 다 얻으면 중세 왕국 열리는 거」) */
export function openCollections(roster: Character[], owned: readonly number[]): string[] {
  const open = new Set([FIRST_COLLECTION, ...roster.filter((c) => owned.includes(c.id)).map((c) => c.col)]);
  const chain = CHAIN();
  chain.slice(1).forEach((name, i) => {
    const { have, total } = basicProgress(roster, owned, chain[i]);
    if (total > 0 && have === total && roster.some((c) => c.col === name)) open.add(name);
  });
  return COLLECTIONS.map((c) => c.name).filter((name) => open.has(name));
}

/** 들어갈 수 있는 마을 공간: 열린 컬렉션과 짝인 공간 */
export function openSpaces(roster: Character[], owned: readonly number[], now = Date.now()): string[] {
  const open = new Set(openCollections(roster, owned));
  return COLLECTIONS.flatMap((c) => (c.space && open.has(c.name) && (!c.from || now >= Date.parse(c.from)) ? [c.space] : []));
}

/** 아직 안 열린 다음 컬렉션, 그 캐릭터를 가장 빨리 받는 레벨, 바로 앞 컬렉션의 기본 캐릭터 모은 수(2026-12-04).
 *  그 컬렉션 캐릭터를 한 명 얻거나 앞 컬렉션 기본을 다 모으면 열린다(openCollections). 마스터·유니크는 안내하지 않는다 */
export function nextCollection(roster: Character[], owned: readonly number[]): { name: string; level: number | null; prev: string | null; have: number; total: number } | null {
  const open = new Set(openCollections(roster, owned));
  const chain = CHAIN();
  const at = chain.findIndex((name) => !open.has(name) && roster.some((r) => r.col === name));
  if (at < 0) return null;
  const name = chain[at];
  const prev = at > 0 ? chain[at - 1] : null;
  const levels = roster.filter((r) => r.col === name).flatMap((r) => { const m = r.how.match(/Lv\.(\d+)/); return m ? [Number(m[1])] : []; });
  return { name, level: levels.length ? Math.min(...levels) : null, prev, ...(prev ? basicProgress(roster, owned, prev) : { have: 0, total: 0 }) };
}

/** 이번에 얻어서 새로 열린 컬렉션. 얻은 캐릭터의 컬렉션이 먼저, 기본을 다 모아 열린 다음 컬렉션이 그다음. 없으면 null */
export function newlyOpened(roster: Character[], before: readonly number[], got: number): string | null {
  if (!roster.some((c) => c.id === got)) return null;
  const was = new Set(openCollections(roster, before));
  const now = openCollections(roster, [...before, got]).filter((name) => !was.has(name));
  const col = roster.find((c) => c.id === got)?.col;
  return now.find((name) => name === col) ?? now[0] ?? null;
}

const TEXTS = ['name', 'age', 'job', 'mbti', 'say', 'story', 'how', 'odds', 'price'];

/** 우리가 올린 파일이지만, 모양이 다르면 화면이 깨지는 대신 "준비 전"으로 둔다 */
/** 성별(2026-12-08 사용자 「캐릭터카드에 전부 성별좀 추가해줘」). 1~48은 음성·설정 문서, 49~101은 그림을 보고 사용자가 확인(80 로아 여, 98 아르카 남).
 *  명단(roster.json)을 다시 올리지 않도록 번호로 둔다. 여기 없는 번호는 남자다 */
export const FEMALE_IDS = [1, 2, 5, 6, 7, 9, 12, 15, 16, 17, 21, 23, 26, 28, 29, 31, 32, 34, 37, 40, 42, 45, 46, 48,
  50, 53, 54, 58, 59, 61, 62, 63, 65, 67, 69, 70, 71, 73, 74, 76, 79, 81, 87, 88, 91, 93, 95, 96, 97, 99,
  106, 107, 108, 109, 113, 114, 116, 117];
const FEMALE = new Set(FEMALE_IDS);
export const sexMark = (id: number) => (FEMALE.has(id) ? '♀' : '♂');
/** 카드 한 줄 설명: 나이 · 성별 · 직업 · MBTI */
export function cardMeta(c: { id: number; age?: string; job?: string; mbti?: string }): string {
  return [c.age && `${c.age}세`, sexMark(c.id), c.job, c.mbti].filter(Boolean).join(', ');
}

export function parseRoster(text: string): Character[] | null {
  try {
    const list: unknown = JSON.parse(text);
    if (!Array.isArray(list) || list.length === 0) return null;
    const names = new Set(COLLECTIONS.map((c) => c.name));
    const ok = list.every((c) => Number.isInteger(c?.id) && names.has(c.col) && GRADES.includes(c.g) && TEXTS.every((k) => typeof c[k] === 'string'));
    return ok ? (list as Character[]) : null;
  } catch {
    return null;
  }
}

/** 얻기 전에는 이야기·말버릇을 브라우저로 보내지 않는다 */
export function hideLocked(list: Character[], owned: ReadonlySet<number>): Character[] {
  return list.map((c) => (owned.has(c.id) ? c : { ...c, say: '', story: '' }));
}
