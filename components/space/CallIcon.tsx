// 통화 버튼 그림(GAME-357, 2027-01-01 「버튼은 아이콘으로만 간단하게 표시해도 충분할거같음」). 꺼지면 빗금을 긋는다
const PATH = {
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></>,
  cam: <><rect x="3" y="6.5" width="12.5" height="11" rx="2.5" /><path d="m15.5 11 5.5-3v8l-5.5-3z" /></>,
  screen: <><rect x="3" y="4.5" width="18" height="12" rx="2" /><path d="M9 20.5h6M12 16.5v4M12 13.5v-6m-2.5 2.5L12 7.5l2.5 2.5" /></>,
  ear: <><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3.5" y="13.5" width="4" height="6.5" rx="1.8" /><rect x="16.5" y="13.5" width="4" height="6.5" rx="1.8" /></>,
  gear: <><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h7M15 17h5" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="13" cy="17" r="2" /></>,
  up: <path d="m6 15 6-6 6 6" />, down: <path d="m6 9 6 6 6-6" />,
  out: <path d="M3.5 14.5c-.6-3 3.4-5.5 8.5-5.5s9.100 2.500 8.500 5.500c-.2 1-1 1.300-2 1.100l-2.300-.5c-.8-.2-1.200-.7-1.200-1.500v-1.300a11 11 0 0 0-6 0v1.300c0 .8-.4 1.300-1.200 1.500l-2.300.5c-1 .2-1.800-.1-2-1.100z" fill="currentColor" />,
};
export function CallIcon({ name, off }: { name: keyof typeof PATH; off?: boolean }) {
  return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATH[name]}{off && <path d="M4 3.500 20 20.500" />}</svg>;
}
