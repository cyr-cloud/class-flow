// 마을 의상 인기투표 창을 띄울지(GAME-110). components/space/VotePopup.tsx가 쓴다

/** 한국 시간 오늘 [연-월, 일] */
export function kstToday(now = new Date()): [string, number] {
  const k = new Date(now.getTime() + 9 * 3600_000);
  return [k.toISOString().slice(0, 7), k.getUTCDate()];
}
const key = (month: string) => `classflow-vote-hide:${month}`;
let shown = false;

/** 지금 띄워야 하는지: 1~15일이고, 이 페이지에서 아직 안 띄웠고, 이달 「다시 보지 않기」를 누르지 않았을 때 */
export function shouldShowVote(now = new Date()): boolean {
  const [month, day] = kstToday(now);
  if (shown || day > 15) return false;
  try { return localStorage.getItem(key(month)) !== "1"; } catch { return true; }
}

export const markVoteShown = () => { shown = true; };
/** 이달 투표 창 다시 보지 않기 */
export function hideVote(now = new Date()) { try { localStorage.setItem(key(kstToday(now)[0]), "1"); } catch { /* 저장 못 해도 이번엔 닫는다 */ } }
