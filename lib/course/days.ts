// 노션식 과정 운영 (CLS-00): 과정 > 일자 > 실습. 입력 규칙은 DB 검사(202612060004_class_days)와 같다.
// 설계: docs/notion-style-course-design.md

import { optionalHttpsUrl, type Parsed } from './model.ts';

/** 수업 일정 표의 종류 (노션 「AI-PM 과정 일정」 태그와 같다) */
export const DAY_KINDS = {
  class: '수업',
  project: '프로젝트',
  presentation: '발표',
  mentoring: '멘토링',
  special: '특강',
  off: '휴강',
} as const;
export type DayKind = keyof typeof DAY_KINDS;

/** 과정 홈 칸 (노션 콜아웃) */
export const BLOCK_KINDS = {
  notice: '📌 과정 공지',
  contact: '✅ 강사 연락처',
  links: '🔗 참고 링크',
  materials: '🔖 수업자료',
  curriculum: '🗺️ 전체 커리큘럼',
  extra: '📚 추가 학습자료',
  project: '🚩 프로젝트',
} as const;
export type BlockKind = keyof typeof BLOCK_KINDS;

export interface DayLink {
  label: string;
  url: string;
}

export interface ClassDay {
  id: string;
  course_id: string;
  day: string; // YYYY-MM-DD
  title: string;
  time_text: string;
  kind: DayKind;
  summary: string;
  deck_url: string | null;
  deck_name: string | null;
  html_url: string | null;
  extras: DayLink[];
  visible: boolean;
  updated_at: string;
}

export interface CourseBlock {
  id: string;
  course_id: string;
  kind: BlockKind;
  title: string;
  body_md: string;
  links: DayLink[];
  position: number;
  visible: boolean;
  updated_at: string;
}

export interface MyCourse {
  id: string;
  slug: string;
  title: string;
  org: string;
  starts_on: string | null;
  ends_on: string | null;
  visibility: 'draft' | 'unlisted' | 'public';
  day_count: number;
  next_day: string | null;
  updated_at: string;
}

export type DayInput = Pick<ClassDay, 'day' | 'title' | 'time_text' | 'kind' | 'summary' | 'deck_url' | 'deck_name' | 'html_url' | 'extras' | 'visible'>;

type Fields = Record<string, unknown>;
const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim() : '');
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** 「2026-11-03」 → 진짜 있는 날짜면 그대로, 아니면 null */
export function parseDate(value: unknown): string | null {
  const v = text(value);
  if (!DATE_PATTERN.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : null;
}

/** 노션 일자 페이지 제목처럼: 2026-11-03 → 「26.11.03.Tue」 */
export function dayTitle(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return `${date.slice(2, 4)}.${date.slice(5, 7)}.${date.slice(8, 10)}.${WEEKDAYS[d.getUTCDay()]}`;
}

/** 링크 묶음: 줄마다 「이름 | https://주소」 또는 주소만. 잘못된 줄 번호를 돌려준다 */
export function parseLinks(value: unknown, max = 20): { ok: true; value: DayLink[] } | { ok: false; line: number } {
  const lines = text(value).split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length > max) return { ok: false, line: max + 1 };
  const out: DayLink[] = [];
  for (const [i, line] of lines.entries()) {
    const bar = line.lastIndexOf('|');
    const rawUrl = bar >= 0 ? line.slice(bar + 1).trim() : line;
    const url = optionalHttpsUrl(rawUrl);
    if (!url.ok || !url.value) return { ok: false, line: i + 1 };
    const label = (bar >= 0 ? line.slice(0, bar).trim() : '') || new URL(url.value).hostname;
    if ([...label].length > 80) return { ok: false, line: i + 1 };
    out.push({ label, url: url.value });
  }
  return { ok: true, value: out };
}

export function linksToText(links: DayLink[]): string {
  return links.map((l) => `${l.label} | ${l.url}`).join('\n');
}

export function parseDayInput(f: Fields): Parsed<DayInput> {
  const errors: Record<string, string> = {};
  const day = parseDate(f.day);
  const title = text(f.title).replace(/\s+/g, ' ') || (day ? dayTitle(day) : '');
  const timeText = text(f.time_text);
  const kind = (text(f.kind) || 'class') as DayKind;
  const summary = text(f.summary).replace(/\s+/g, ' ');
  const deck = optionalHttpsUrl(f.deck_url);
  const html = optionalHttpsUrl(f.html_url);
  const deckName = text(f.deck_name);
  const extras = parseLinks(f.extras);

  if (!day) errors.day = '날짜를 골라 주세요.';
  if (!title || [...title].length > 60) errors.title = '제목은 1~60자로 적어 주세요.';
  if ([...timeText].length > 40) errors.time_text = '시간은 40자까지 적을 수 있어요.';
  if (!(kind in DAY_KINDS)) errors.kind = '종류를 골라 주세요.';
  if ([...summary].length > 200) errors.summary = '주제는 200자까지 적을 수 있어요.';
  if (!deck.ok) errors.deck_url = '교안은 https:// 로 시작하는 주소만 넣을 수 있어요.';
  if (!html.ok) errors.html_url = '웹교안은 https:// 로 시작하는 주소만 넣을 수 있어요.';
  if ([...deckName].length > 120) errors.deck_name = '교안 이름은 120자까지 적을 수 있어요.';
  if (!extras.ok) errors.extras = `추가 자료 ${extras.line}번째 줄을 확인해 주세요. 「이름 | https://주소」 모양으로 20줄까지.`;
  if (Object.keys(errors).length || !day || !extras.ok) return { ok: false, errors };
  return {
    ok: true,
    value: {
      day,
      title,
      time_text: timeText,
      kind,
      summary,
      deck_url: deck.ok ? deck.value : null,
      deck_name: deckName || null,
      html_url: html.ok ? html.value : null,
      extras: extras.value,
      visible: f.visible === undefined ? true : f.visible === true || f.visible === 'on' || f.visible === 'true',
    },
  };
}

/** 한국 시간 오늘(YYYY-MM-DD) */
export function seoulToday(now: number): string {
  return new Date(now + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** 과정 홈에서 맨 위에 둘 일자: 오늘 → 없으면 가장 가까운 다음 → 없으면 마지막. 나머지는 지난/다음으로 나눈다 */
export function splitDays<T extends { day: string }>(days: T[], today: string): { focus: T | null; upcoming: T[]; past: T[] } {
  const sorted = [...days].sort((a, b) => a.day.localeCompare(b.day));
  const focus = sorted.find((d) => d.day >= today) ?? sorted.at(-1) ?? null;
  return {
    focus,
    upcoming: sorted.filter((d) => d !== focus && d.day > today),
    past: sorted.filter((d) => d !== focus && d.day < today).reverse(),
  };
}

/** 일자 주소 /courses/[과정]/d/2026-11-03 (링크 공개면 열쇠를 들고 다닌다) */
export function dayPath(slug: string, key: string | null, day: string): string {
  const path = `/courses/${encodeURIComponent(slug)}/d/${day}`;
  return key ? `${path}?key=${encodeURIComponent(key)}` : path;
}
