// 노션식 과정 운영 (CLS-00): 과정 > 일자 > 실습. 입력 규칙은 DB 검사(202612060004_class_days)와 같다.
// 설계: docs/notion-style-course-design.md

import { optionalHttpsUrl, SLUG_PATTERN, VISIBILITIES, type Parsed, type Visibility } from './model.ts';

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
  notice: '📌 수업 공지',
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
  /** 실시간 수업 코드(CLS-42). 강사가 「실시간 수업 시작」을 누를 때만 생긴다 */
  live_code?: string | null;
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
  // 웹교안은 https 주소 또는 이 사이트의 움직이는 교안(/lectures/이름/) — 후자는 실시간 수업 슬라이드 자리에 뜬다(CLS-44)
  const local = lectureIndex(f.html_url);
  const html = local ? { ok: true as const, value: local } : optionalHttpsUrl(f.html_url);
  const deckName = text(f.deck_name);
  const extras = parseLinks(f.extras);

  if (!day) errors.day = '날짜를 골라 주세요.';
  if (!title || [...title].length > 60) errors.title = '제목은 1~60자로 적어 주세요.';
  if ([...timeText].length > 40) errors.time_text = '시간은 40자까지 적을 수 있어요.';
  if (!(kind in DAY_KINDS)) errors.kind = '종류를 골라 주세요.';
  if ([...summary].length > 200) errors.summary = '주제는 200자까지 적을 수 있어요.';
  if (!deck.ok) errors.deck_url = '교안은 https:// 로 시작하는 주소만 넣을 수 있어요.';
  if (!html.ok) errors.html_url = '웹교안은 https:// 주소나 /lectures/교안이름/ 만 넣을 수 있어요.';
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

/** 실시간 수업 코드 (CLS-42): 영문 소문자·숫자 10자. 날짜나 id에서 만들지 않는다(학생이 먼저 강사 화면을 열 수 없게) */
export function newLiveCode(random: (n: number) => Uint8Array): string {
  const abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(random(10), (b) => abc[b % abc.length]).join('');
}

export function cleanLiveCode(value: unknown): string | null {
  return typeof value === 'string' && /^[a-z0-9]{8,16}$/.test(value) ? value : null;
}

/**
 * 학생 화면에 바로 띄울 교안 주소 (CLS-42). 끼워 넣을 수 없는 주소면 null(링크만 보인다).
 * 구글 드라이브 파일 → /preview, 구글 슬라이드 → /embed, https PDF → 그대로.
 * 우리 사이트 주소(/…)는 지금 다른 화면에 끼워 넣지 못하게 막혀 있어(frame-ancestors 'none') 넣지 않는다 — CLS-44에서.
 */
/** /lectures/<이름>/ 꼴이면 /lectures/<이름>/index.html 로 맞춘다(끝 / 없이 열면 그림 경로가 깨진다). 아니면 null */
export function lectureIndex(value: unknown): string | null {
  const m = typeof value === 'string' ? value.trim().match(/^\/lectures\/([a-z0-9][a-z0-9-]{0,60})(\/|\/index\.html)?$/) : null;
  return m ? `/lectures/${m[1]}/index.html` : null;
}

/** 실시간 수업에 띄울 움직이는 교안 폴더(/lectures/<이름>/). 차시 웹교안이 이 사이트 교안일 때만 */
export function liveWebDeck(url: string | null | undefined): string | null {
  return lectureIndex(url)?.replace(/index\.html$/, '') ?? null;
}

export function embedDeckUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const local = lectureIndex(url);
  if (local) return local;
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const drive = u.hostname === 'drive.google.com' && u.pathname.match(/^\/file\/d\/([\w-]+)/);
  if (drive) return `https://drive.google.com/file/d/${drive[1]}/preview`;
  const slides = u.hostname === 'docs.google.com' && u.pathname.match(/^\/presentation\/d\/([\w-]+)/);
  if (slides) return `https://docs.google.com/presentation/d/${slides[1]}/embed`;
  if (/\.pdf$/i.test(u.pathname)) return u.href;
  return null;
}

/** 일자 주소 /courses/[과정]/d/2026-11-03 (링크 공개면 열쇠를 들고 다닌다) */
export function dayPath(slug: string, key: string | null, day: string): string {
  const path = `/courses/${encodeURIComponent(slug)}/d/${day}`;
  return key ? `${path}?key=${encodeURIComponent(key)}` : path;
}

/** 강사가 마이페이지에서 만드는 과정 (CLS-02). 채널은 실시간 수업, 처음엔 준비 중 */
export interface MyCourseInput {
  title: string;
  slug: string;
  org: string;
  starts_on: string | null;
  ends_on: string | null;
  visibility: Visibility;
}

export function parseMyCourseInput(f: Fields): Parsed<MyCourseInput> {
  const errors: Record<string, string> = {};
  const title = text(f.title).replace(/\s+/g, ' ');
  const slug = text(f.slug).toLowerCase();
  const org = text(f.org).replace(/\s+/g, ' ');
  const startsRaw = text(f.starts_on);
  const endsRaw = text(f.ends_on);
  const starts = startsRaw ? parseDate(startsRaw) : null;
  const ends = endsRaw ? parseDate(endsRaw) : null;
  const visibility = (text(f.visibility) || 'draft') as Visibility;

  if (!title || [...title].length > 80) errors.title = '수업 이름은 1~80자로 적어 주세요.';
  if (slug.length < 2 || slug.length > 60 || !SLUG_PATTERN.test(slug)) errors.slug = '주소는 영문 소문자, 숫자와 하이픈(-)으로 2~60자. 예: sesac-ax-planner-2';
  if ([...org].length > 60) errors.org = '기관 이름은 60자까지 적을 수 있어요.';
  if (startsRaw && !starts) errors.starts_on = '시작일을 확인해 주세요.';
  if (endsRaw && !ends) errors.ends_on = '종료일을 확인해 주세요.';
  if (starts && ends && starts > ends) errors.ends_on = '종료일이 시작일보다 앞이에요.';
  if (!(visibility in VISIBILITIES)) errors.visibility = '공개 범위를 골라 주세요.';
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { title, slug, org, starts_on: starts, ends_on: ends, visibility } };
}

/** 「2027.01.07 ~ 05.18」 같은 기간 표시. 둘 다 없으면 빈 글자 */
export function periodText(starts: string | null | undefined, ends: string | null | undefined): string {
  const f = (d: string) => d.replace(/-/g, '.');
  if (starts && ends) return starts.slice(0, 4) === ends.slice(0, 4) ? `${f(starts)} ~ ${f(ends).slice(5)}` : `${f(starts)} ~ ${f(ends)}`;
  if (starts) return `${f(starts)} ~`;
  if (ends) return `~ ${f(ends)}`;
  return '';
}

/** 마이페이지에 「내 과정」을 보일 사람: 강사 또는 관리자 */
export function canTeach(roles: readonly string[]): boolean {
  return roles.includes('instructor') || roles.includes('admin');
}

/** 일자에 붙이는 실습(CLS-12): 제목 + 화면 번호(M41, 비워도 됨). DB 검사와 같다 */
export interface DayLessonInput {
  title: string;
  code: string | null;
}

export const LESSON_CODE_PATTERN = /^[A-Za-z0-9-]{1,12}$/;

export function parseDayLessonInput(f: Fields): Parsed<DayLessonInput> {
  const errors: Record<string, string> = {};
  const title = text(f.title).replace(/\s+/g, ' ');
  const code = text(f.code).toUpperCase();
  if (!title || [...title].length > 80) errors.title = '실습 이름은 1~80자로 적어 주세요.';
  if (code && !LESSON_CODE_PATTERN.test(code)) errors.code = '번호는 영문, 숫자, 하이픈 12자까지. 예: M41';
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { title, code: code || null } };
}

/** 강사 메모 길이 (DB 검사 20000자) */
export const NOTE_MAX = 20000;
/** 학생 정보 탭(CLS-101) — 강사만 보는 명단 마크다운 한 장 */
export const ROSTER_MAX = 30000;

/** 과정 홈 칸 (CLS-03·05·08). 강사 연락처(contact)는 LEGAL-20 확인 뒤 연다(CLS-04) */
export const EDITABLE_BLOCK_KINDS = ['notice', 'links', 'materials', 'curriculum', 'extra', 'project'] as const satisfies readonly BlockKind[];
/** 학생 과정 홈에서 일자 목록보다 위에 두는 칸 */
export const TOP_BLOCK_KINDS: readonly BlockKind[] = ['notice'];
export const BLOCK_BODY_MAX = 8000;
export const BLOCK_LINKS_MAX = 60;

export type BlockInput = Pick<CourseBlock, 'kind' | 'title' | 'body_md' | 'links' | 'visible'>;

/** 「📌 수업 공지」 → 「수업 공지」 (제목을 비웠을 때 기본 제목) */
export function blockDefaultTitle(kind: BlockKind): string {
  return BLOCK_KINDS[kind].replace(/^\S+\s+/, '');
}

export function parseBlockInput(f: Fields): Parsed<BlockInput> {
  const errors: Record<string, string> = {};
  const kind = text(f.kind) as BlockKind;
  const known = (EDITABLE_BLOCK_KINDS as readonly string[]).includes(kind);
  const title = text(f.title).replace(/\s+/g, ' ') || (known ? blockDefaultTitle(kind) : '');
  const body = text(f.body_md);
  const links = parseLinks(f.links, BLOCK_LINKS_MAX);

  if (!known) errors.kind = '칸 종류를 골라 주세요.';
  if (!title || [...title].length > 60) errors.title = '칸 제목은 1~60자로 적어 주세요.';
  if ([...body].length > BLOCK_BODY_MAX) errors.body_md = `내용은 ${BLOCK_BODY_MAX.toLocaleString()}자까지 적을 수 있어요.`;
  if (!links.ok) errors.links = `링크 ${links.line}번째 줄을 확인해 주세요. 「이름 | https://주소」 모양으로 ${BLOCK_LINKS_MAX}줄까지.`;
  if (Object.keys(errors).length || !links.ok) return { ok: false, errors };
  return {
    ok: true,
    value: { kind, title, body_md: body, links: links.value, visible: f.visible === undefined ? true : f.visible === true || f.visible === 'on' || f.visible === 'true' },
  };
}

/** 칸 순서 바꾸기: id를 위(-1)·아래(+1)로 한 칸 옮긴 새 순서. 못 옮기면 null */
export function moveInOrder(ids: readonly string[], id: string, dir: -1 | 1): string[] | null {
  const i = ids.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return null;
  const out = [...ids];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** 수업 일정 표의 날짜 칸: 2027-01-07 → 「01.07 (목)」 */
export function scheduleDate(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return `${date.slice(5, 7)}.${date.slice(8, 10)} (${'일월화수목금토'[d.getUTCDay()]})`;
}

/** 설문 결과 페이지 (CLS-130) */
export const resultsPath = (slug: string, key: string | null, day: string) => dayPath(slug, key, day).replace(/(\?|$)/, '/results$1');
