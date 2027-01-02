// 알림과 이벤트 (GAME-32). 문구는 여기, 누가 무엇을 받았고 읽었는지는 DB user_notices에 둔다.

export interface NoticeRow { key: string; created_at: string; read_at: string | null }
export interface Notice {
  key: string;
  icon: string;
  title: string;
  body: string;
  date: string;
  read: boolean;
  /** 누르면 쪽지를 연다 */
  letter: boolean;
  /** 누르면 갈 곳 */
  href?: string;
}

interface Event {
  key: string; icon: string; title: string; body: string; from: string; to: string; href?: string;
  /** 있으면 헤더 아래 띠 배너로도 모두에게(로그인 없이) 보인다 */
  banner?: { text: string; link: string };
}

/** 모두에게 보이는 이벤트. from 이상 to 미만(한국 시간)일 때 나온다 */
export const EVENTS: Event[] = [
  {
    key: 'event-xmas2026',
    icon: '🎄',
    title: '12월 첫 알 이벤트',
    body: '12월 1일부터 31일까지 첫 알을 열면 유코 강사의 쪽지가 도착해요. 먼저 가입한 사람도 모두 한 번씩, 무료예요.',
    from: '2026-12-01T00:00:00+09:00',
    to: '2027-01-01T00:00:00+09:00',
    href: '/me',
  },
  {
    // 1월 첫 알 이벤트(GAME-108): 1월에 첫 알을 열면 8명 중 하나가 나오고, 그 캐릭터의 붉은 양 의상이 쪽지로 온다(DB sheep2027_mine)
    key: 'event-sheep2027',
    icon: '🐑',
    title: '1월 붉은 양 첫 알 이벤트',
    body: '1월 1일부터 31일까지 첫 알을 열면 오피스 기본 8명 중 한 명이 나오고, 유코 강사의 새해 쪽지로 붉은 양 의상이 와요. 무료예요.',
    from: '2027-01-01T00:00:00+09:00',
    to: '2027-02-01T00:00:00+09:00',
    href: '/me',
  },
  {
    // 12월 의상 인기투표 결과(GAME-205, 2026-12-16 사용자 「전부다 만들어도될거같아」 · 「투표해준 사람들에게 투표한 캐릭터 의상 선물해줘」). 붉은 양 그림은 1월 전 비공개라 글로만 알린다
    key: 'event-vote-2026-12',
    icon: '🗳️',
    title: '1월 의상 인기투표 결과',
    body: '1~3위만이 아니라 7명(별이, 이현, 토리, 현, 대시, 유안, 루네)의 붉은 양 의상을 만들어요. 1월 1일부터 발자국 상점에서 그 캐릭터를 가진 사람이 살 수 있어요. 투표해 준 분께는 투표한 캐릭터의 의상을 1월 1일에 유코 강사가 쪽지로 선물해요.',
    from: '2026-12-16T00:00:00+09:00',
    to: '2027-01-01T00:00:00+09:00',
    href: '/me/characters',
  },
  {
    // 유코 강사 연말모임 참석 설문(구글폼). 12월 15일이 끝나면 배너·알림 모두 사라진다
    key: 'event-yearend2026',
    icon: '🥂',
    title: '유코 강사 연말모임 초대',
    body: '연말모임에 초대해요! 눌러서 참석 설문을 남겨 주세요.',
    from: '2026-12-04T00:00:00+09:00',
    to: '2026-12-16T00:00:00+09:00',
    href: 'https://forms.gle/qLBpeP4T7JhAdsDJ7',
    banner: { text: '🎄 유코 강사 연말모임에 초대해요!', link: '참석 설문 남기기 →' },
  },
  {
    // 배움 오솔길 공개 알림(NOTI-01, 2026-12-16 사용자 「배움 오솔길 오픈한것도 공지랑 배너에 띄워주고」). 새 화면 문구라 아이콘은 비운다(이모지 금지)
    key: 'event-practice-open',
    icon: '',
    title: '배움 오솔길이 열렸어요',
    body: '읽기 자료를 읽고 문제를 차례로 풀면서 발자국을 모으는 곳이에요. 파이썬 기초와 「프롬프트 설계 기초」, 「검증과 구조화 출력」, 「RAG 기초」, 「보안과 명세」 과목이 열려 있어요. 위쪽 「배움 오솔길」 탭에서 시작해요.',
    from: '2026-12-16T00:00:00+09:00',
    to: '2027-01-01T00:00:00+09:00',
    href: '/practice',
    banner: { text: '배움 오솔길이 열렸어요. 읽고 풀면서 발자국을 모아 보세요', link: '바로 가기 →' },
  },
];

const live = (e: Event, now: Date) => now >= new Date(e.from) && now < new Date(e.to);

/** 사이트 밖 주소(설문 등)는 새 탭으로 연다 */
export const isExternal = (href: string) => /^https:\/\//.test(href);

export interface Banner { key: string; text: string; link: string; href: string }

/** 지금 띄울 띠 배너. 기간이 지나면 null이라 저절로 사라진다 */
export function activeBanner(now = new Date()): Banner | null {
  const e = EVENTS.find((x) => x.banner && x.href && live(x, now));
  return e?.banner && e.href ? { key: e.key, text: e.banner.text, link: e.banner.link, href: e.href } : null;
}

const PERSONAL: Record<string, Pick<Notice, 'icon' | 'title' | 'body' | 'letter' | 'href'>> = {
  welcome: { icon: '🎉', title: '가입을 축하드립니다!', body: '도파민 터지는 수업, 함께 해볼까요?', letter: false, href: '/me' },
  xmas2026: { icon: '💌', title: '유코 강사에게서 쪽지가 도착했어요', body: '눌러서 열어 보세요.', letter: true },
  sheep2027: { icon: '🧧', title: '유코 강사에게서 새해 쪽지가 도착했어요', body: '눌러서 열어 보세요.', letter: true },
  // 의상 인기투표 선물(GAME-205): 투표한 캐릭터의 붉은 양 의상. DB sheepvote2027_mine이 2027-01-01부터 넣는다
  sheepvote2027: { icon: '🐑', title: '투표해 줘서 고마워요! 유코 강사의 선물 쪽지가 도착했어요', body: '눌러서 열어 보세요.', letter: true },
  // 입점 세트 2번의 이름과 로고를 바꾼 이유(2027-01-01 사용자 「학생한텐 너가 이래서 이름 바꿧다고 쪽지 보내줘」). 만든 사람 한 명에게만 DB에 넣는다
  'event-stallname-2': { icon: '🦁', title: '내 천막의 이름을 바꿨어요', body: '멋진 세트 고마워요! 실제 야구단의 로고와 이름은 상표라서 우리 야시장에서 쓸 수 없어요. 그래서 로고를 빼고 브랜드는 「푸른 사자단」, 세트는 「최강 사자 세트」로 바꿨어요. 그림도 마을에 맞게 새로 그려서 1월 1일 저녁 6시에 열려요. 다른 이름이 좋으면 유코 강사에게 알려 주세요.', letter: false, href: '/space' },
};

// 매달 명예의 전당 부문 1위 축하 쪽지(GAME-71). DB award_village_mvp가 발자국 1,000과 함께 'mvp-YYYY-MM-부문'을 넣는다
/** 1·2·3위 발자국(DB award_village_mvp와 같게) */
export const MVP_PRIZE = [1000, 500, 300];
const MVP_TITLE: Record<string, string> = { study: '🏅 참여 MVP', catch: '✨ 꼬마 AI 사냥꾼', duel: '⚔️ 대결왕', focus: '⏱️ 집중왕', case: '🗂️ 명탐정', channel: '📺 인기 채널' };
/** 내 채널 월간 1·2·3위 발자국(GAL-15, DB channel_settle과 같게) */
export const CHANNEL_PRIZE = [500, 300, 200];
// 야시장 입점(GAME-309, 2026-12-30 사용자 「알림도 오게 해줘 마을에서도 볼수있게」). DB 202612301900_stall_notices가 'stall-종류-신청번호'로 넣는다
const STALL: Record<string, [string, string]> = {
  new: ['야시장 입점 신청이 들어왔어요', '관리자 화면에서 그림 세 개를 확인하고 승인하거나 돌려보내 주세요.'],
  ok: ['야시장 입점이 승인됐어요!', '금요일 저녁 6시에 내 천막이 열려요. 하나라도 팔리면 세 개를 모두 만들어서 나에게도 보내요.'],
  no: ['입점 신청을 다시 준비해 주세요', '신청 창에서 이유를 보고, 그림을 고쳐서 다시 낼 수 있어요.'],
  sold: ['내 물건이 처음 팔렸어요!', '팔린 값의 절반을 발자국으로 넣었어요. 이제 세 개를 모두 만들어서 나에게도 보내요.'],
  cancel: ['내 세트 판매가 취소됐어요', '신청 창에서 이유를 볼 수 있어요. 산 사람에게는 발자국을 모두 돌려줬어요.'],
  done: ['내 세트가 완성됐어요!', '세 개를 모두 보냈어요. 마을의 「내 모습」에서 확인해 보세요.'],
  back: ['예약한 물건이 취소됐어요', '쓴 발자국을 모두 돌려줬어요.'],
  got: ['예약한 물건이 도착했어요!', '마을의 「내 모습」에서 입거나 타 보세요.'],
};
/** 입점 알림의 종류. 아니면 null */
export const stallNotice = (key: string) => /^stall-(new|ok|no|sold|cancel|done|back|got)-\d+$/.exec(key)?.[1] ?? null;
// 룸메이트(GAME-287). DB 202612311200_house_mate가 'mate-종류-번호'로 넣는다. 집 창은 마을에서 그 집을 누르거나 위쪽 존 이름을 누르면 열린다
const MATE: Record<string, [string, string]> = {
  wish: ['함께 살고 싶다는 사람이 있어요', '마을 게시판의 「룸메 구해요」나 내 집 창에서 누구인지 보고 고를 수 있어요.'],
  ask: ['함께 살자는 부탁이 왔어요', '마을 위쪽의 존 이름을 누르면 맨 위에 있어요. 3일 안에 답해 주세요.'],
  yes: ['룸메이트가 생겼어요!', '다음 월세 날부터 월세를 반씩 나눠 내요.'],
  no: ['함께 살기를 거절했어요', '집 창에서 다른 사람에게 부탁할 수 있어요.'],
  left: ['룸메이트가 나갔어요', '다음 월세부터 혼자 내요. 집 창에서 새 룸메이트를 찾을 수 있어요.'],
  soon: ['다음 월세 날에 집에서 나가요', '집주인이 함께 살기를 그만하기로 했어요. 이미 낸 주는 그대로 살 수 있어요.'],
  out: ['룸메이트 기간이 끝났어요', '이번 월세는 내지 않았어요. 빈 집에 입주하거나 다른 사람과 살 수 있어요.'],
  short: ['월세가 모자라 집에서 나왔어요', '내 몫의 발자국이 모자랐어요. 집주인이 이번 월세를 모두 냈어요.'],
  alone: ['이번 월세를 혼자 냈어요', '룸메이트의 발자국이 모자라서 전부 내고 집을 지켰어요. 룸메이트는 나갔어요.'],
  own: ['집을 이어받았어요!', '이제 내가 집주인이에요. 등급은 그대로예요. 다음 월세부터는 내가 내요.'],
  lost: ['집을 룸메이트가 이어받았어요', '월세 날에 발자국이 모자라서, 룸메이트가 전부 내고 새 집주인이 됐어요. 둔 가구는 내 가방에 있어요.'],
  gone: ['살던 집이 비었어요', '월세 날에 두 사람 모두 발자국이 모자랐어요.'],
};
// 서비스 발사대(GAL-18). DB 202612310800_launch_pad가 'launch-종류-서비스[-후기]'로 넣는다
const LAUNCH_NOTE: Record<string, [string, string, string]> = {
  new: ['🚀', '새 서비스가 올라왔어요', '바로 공개됐어요. 주소와 화면이 괜찮은지 확인해 주세요.'],
  go: ['🚀', '내 서비스가 발사됐어요!', '다섯 명이 써 봤고, 후기를 보고 고쳤어요. 「발사했어요」 칸에서 볼 수 있어요.'],
  review: ['📝', '내 서비스에 후기가 왔어요', '도움이 됐다면 「도움 됐어요」를 눌러 주세요. 쓴 사람이 연료를 하나 더 받아요.'],
  helped: ['⛽', '내 후기가 도움이 됐대요!', '고마운 마음으로 연료를 하나 더 받았어요.'],
  report: ['🚩', '서비스 발사대에 신고가 들어왔어요', '관리자 화면에서 이유를 보고 숨기거나 그대로 둘 수 있어요.'],
};
export function personal(key: string): Pick<Notice, 'icon' | 'title' | 'body' | 'letter' | 'href'> | null {
  const s = stallNotice(key);
  if (s) return { icon: '🎪', title: STALL[s][0], body: STALL[s][1], letter: false, href: s === 'new' ? '/admin/stalls' : '/space' };
  const l = /^launch-(new|go|review|helped|report)-(\d+)(?:-\d+)?$/.exec(key);
  if (l) { const [icon, title, body] = LAUNCH_NOTE[l[1]]; return { icon, title, body, letter: false, href: l[1] === 'report' ? '/admin/launch' : `/launch/${l[2]}` }; }
  // 골목 단골 도장 꼬리 여덟 개를 다 모은 학생이 나오면 관리자에게(GAME-361)
  if (/^golmok-full-[0-9a-f]{10}$/.test(key)) return { icon: '🏮', title: '단골 도장 선물을 모두 모은 사람이 나왔어요', body: '새 선물을 준비할 때예요. 나중에 더해도 이 사람은 다음 판에서 바로 받아요. 그때까지는 도장 다섯 개마다 발자국 10개를 받아요.', letter: false };
  const r = /^mate-([a-z]+)-\d+$/.exec(key)?.[1];
  if (r && MATE[r]) return { icon: '🤝', title: MATE[r][0], body: MATE[r][1], letter: false };
  // GAME-126 · 2026-12-08 사용자 「각 부문별 1등 100, 2등 50, 3등 30」 — 2·3위는 'mvp-YYYY-MM-부문-2' · '-3'
  const m = /^mvp-(\d{4})-(\d{2})-(study|catch|duel|focus|case|channel)(?:-([23]))?$/.exec(key);
  if (m) {
    const place = Number(m[4] ?? 1);
    return { icon: '🏆', title: `${Number(m[2])}월 ${MVP_TITLE[m[3]]} ${place}위, 축하해요!`, body: `선물로 발자국 ${(m[3] === 'channel' ? CHANNEL_PRIZE : MVP_PRIZE)[place - 1].toLocaleString()}개를 넣어 드렸어요. 다음 달에도 기대할게요!`, letter: false, href: '/me/footprints' };
  }
  // 친구 초대 단계마다(GAL-17, DB invite_pay)
  const v = /^invite-(join|quiz|level)-[0-9a-f]{10}$/.exec(key)?.[1];
  if (v) return { icon: '🎁', title: v === 'join' ? '초대한 친구가 가입했어요!' : v === 'quiz' ? '초대한 친구가 첫 퀴즈를 맞혔어요!' : '초대한 친구가 레벨 2가 됐어요!', body: `고마운 마음으로 발자국 100개를 넣어 드렸어요.${v === 'level' ? '' : ' 친구가 더 하면 또 받아요.'}`, letter: false, href: '/me/footprints' };
  return PERSONAL[key] ?? null;
}

/** 새 것이 위로. 가입 축하는 맨 처음 받은 알림이라 언제나 맨 아래에 온다 */
export function noticeList(rows: NoticeRow[], now = new Date()): Notice[] {
  const read = new Map(rows.map((r) => [r.key, r.read_at !== null]));
  const mine: Notice[] = rows.flatMap((r) => { const p = personal(r.key); return p ? [{ key: r.key, ...p, date: r.created_at, read: r.read_at !== null }] : []; });
  const events: Notice[] = EVENTS.filter((e) => live(e, now)).map((e) => ({
    key: e.key, icon: e.icon, title: e.title, body: e.body, href: e.href, date: e.from, read: read.get(e.key) ?? false, letter: false,
  }));
  const last = (n: Notice) => (n.key === 'welcome' ? 0 : 1);
  return [...mine, ...events].sort((a, b) => last(b) - last(a) || new Date(b.date).getTime() - new Date(a.date).getTime());
}
