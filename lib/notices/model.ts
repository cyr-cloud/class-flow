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

interface Event { key: string; icon: string; title: string; body: string; from: string; to: string; href?: string }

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
];

const PERSONAL: Record<string, Pick<Notice, 'icon' | 'title' | 'body' | 'letter' | 'href'>> = {
  welcome: { icon: '🎉', title: '가입을 축하드립니다!', body: '도파민 터지는 수업, 함께 해볼까요?', letter: false, href: '/me' },
  xmas2026: { icon: '💌', title: '유코 강사에게서 쪽지가 도착했어요', body: '눌러서 열어 보세요.', letter: true },
};

/** 새 것이 위로. 가입 축하는 맨 처음 받은 알림이라 언제나 맨 아래에 온다 */
export function noticeList(rows: NoticeRow[], now = new Date()): Notice[] {
  const read = new Map(rows.map((r) => [r.key, r.read_at !== null]));
  const mine: Notice[] = rows.flatMap((r) => (PERSONAL[r.key] ? [{ key: r.key, ...PERSONAL[r.key], date: r.created_at, read: r.read_at !== null }] : []));
  const events: Notice[] = EVENTS.filter((e) => now >= new Date(e.from) && now < new Date(e.to)).map((e) => ({
    key: e.key, icon: e.icon, title: e.title, body: e.body, href: e.href, date: e.from, read: read.get(e.key) ?? false, letter: false,
  }));
  const last = (n: Notice) => (n.key === 'welcome' ? 0 : 1);
  return [...mine, ...events].sort((a, b) => last(b) - last(a) || new Date(b.date).getTime() - new Date(a.date).getTime());
}
