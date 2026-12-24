// CLS-106 수업 채팅 기록: 화면 · 내려받기에 쓰는 순수 함수(서버 · 브라우저 · 시험 공용).
// 글은 마을 서버 DB에 있고, 누가 읽어도 되는지는 DB 함수 day_chat_access가 정한다(lib/course/chatArchive.ts).

export interface ChatLine { id?: string; name: string; role: string; text: string; createdAt: string }
export interface SessionLog { code: string; live: boolean; messages: ChatLine[]; /** 한도(페이지 수)에 걸려 앞부분을 못 읽었으면 true */ cut: boolean }

const time = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });

/** 서울 시각 「14:03:27」 */
export const seoulTime = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : time.format(d); };
/** 서울 날짜 「2026-12-24」 */
export const seoulDate = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : day.format(d); };

/** 한 차시의 여러 실시간 수업 기록을 시간순 한 줄로. 같은 번호가 두 번 오면 한 번만 */
export function mergeLogs(logs: readonly SessionLog[]): ChatLine[] {
  const seen = new Set<string>();
  const all: ChatLine[] = [];
  for (const log of logs) for (const m of log.messages) {
    const key = `${log.code}:${m.id ?? `${m.createdAt}:${m.name}:${m.text}`}`;
    if (seen.has(key)) continue;
    seen.add(key);
    all.push(m);
  }
  return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** 앞 페이지를 이어 읽을 커서: 받은 것 중 가장 작은 번호. 번호가 없으면(예전 서버) 더 읽지 않는다 */
export function nextCursor(page: readonly ChatLine[], prev: string | null): string | null {
  const ids = page.map((m) => m.id).filter((id): id is string => typeof id === 'string' && /^\d{1,18}$/.test(id));
  if (ids.length === 0 || ids.length !== page.length) return null;
  const min = ids.reduce((a, b) => (Number(a) < Number(b) ? a : b));
  // 같은 커서가 또 나오면(서버가 before를 모름) 멈춘다
  if (prev !== null && Number(min) >= Number(prev)) return null;
  return min;
}

const roleName = (r: string) => (r === 'teacher' ? '강사' : '학생');

/** 엑셀에서 수식으로 읽히지 않게(=, +, -, @로 시작하면 앞에 ') · 큰따옴표로 감싼다 */
function cell(v: string): string {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** CSV(엑셀이 한글을 알아보게 앞에 BOM). 열: 날짜, 시각, 이름, 구분, 내용 */
export function chatCsv(lines: readonly ChatLine[]): string {
  const rows = [['날짜', '시각', '이름', '구분', '내용'], ...lines.map((m) => [seoulDate(m.createdAt), seoulTime(m.createdAt), m.name, roleName(m.role), m.text])];
  return '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** 메모장으로 보는 글. 첫 줄은 제목 */
export function chatTxt(title: string, lines: readonly ChatLine[]): string {
  const body = lines.map((m) => `[${seoulTime(m.createdAt)}] ${m.name}${m.role === 'teacher' ? '(강사)' : ''}: ${m.text.replace(/\r?\n/g, '\n    ')}`);
  return [`${title} · 수업 채팅 기록 (${lines.length}개)`, '', ...body, ''].join('\r\n');
}

/** 내려받는 파일 이름: 「2026-12-24-수업채팅.csv」. 경로 · 따옴표에 쓰이는 글자는 뺀다 */
export function chatFileName(date: string, ext: 'csv' | 'txt'): string {
  const safe = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : 'class';
  return `${safe}-수업채팅.${ext}`;
}
