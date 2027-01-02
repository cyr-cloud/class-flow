import { DAY_KINDS, type ClassDay } from './days.ts';

// CLS-104e 달력용 순수 함수(테스트용으로 화면 파일과 나눔)

/** 「3주차 1일 · AI 골든벨 출전」 → 「3주차 1일」. 주제가 없으면 종류 이름 */
export function calendarLabel(d: Pick<ClassDay, 'summary' | 'kind'>): string {
  const head = (d.summary ?? '').split(' · ')[0].trim();
  return head || DAY_KINDS[d.kind];
}

/** 「3주차 1일 · AI 골든벨 출전」 → 「AI 골든벨 출전」(CLS-104f 달력 칸 두 번째 줄). 없으면 빈 글자 */
export function calendarTopic(d: Pick<ClassDay, 'summary'>): string {
  const parts = (d.summary ?? '').split(' · ');
  return parts.slice(1).join(' · ').trim();
}

/** CLS-104g 종류별 아이콘. 자기주도학습일(TA 운영)은 종류가 프로젝트라도 따로 🌱 */
export const KIND_ICON: Record<ClassDay['kind'], string> = {
  class: '📘',
  project: '🛠️',
  presentation: '🎤',
  mentoring: '💬',
  special: '✨',
  off: '🏖️',
};
export const SELF_STUDY_ICON = '🌱';
export function isSelfStudy(d: Pick<ClassDay, 'summary'>): boolean {
  return (d.summary ?? '').includes('자기주도학습');
}
export function calendarIcon(d: Pick<ClassDay, 'summary' | 'kind'>): string {
  return isSelfStudy(d) ? SELF_STUDY_ICON : KIND_ICON[d.kind];
}

/** 한 달(YYYY-MM)의 달력 칸. 일요일부터 일곱 칸씩, 빈칸은 null, 날짜는 YYYY-MM-DD */
export function monthCells(ym: string): (string | null)[] {
  const [y, m] = ym.split('-').map(Number);
  const cells: (string | null)[] = Array(new Date(Date.UTC(y, m - 1, 1)).getUTCDay()).fill(null);
  for (let n = 1, end = new Date(Date.UTC(y, m, 0)).getUTCDate(); n <= end; n += 1) cells.push(`${ym}-${String(n).padStart(2, '0')}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}
/** 앞뒤 달. shiftMonth('2027-01', -1) → '2026-12' */
export function shiftMonth(ym: string, by: number): string {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}

/** 일정이 걸친 달들(YYYY-MM)을 처음부터 끝까지 빠짐없이 */
export function monthsBetween(days: string[]): string[] {
  if (days.length === 0) return [];
  const sorted = [...days].sort();
  let [y, m] = sorted[0].split('-').map(Number);
  const [ey, em] = sorted[sorted.length - 1].split('-').map(Number);
  const out: string[] = [];
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}
