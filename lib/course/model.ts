// 강의(courses)·차시(lessons) 입력 규칙 (COURSE-01·02). DB 검사(202611160003)와 같은 규칙을 화면에서 먼저 확인한다.
// 스키마: yuco-store/server/supabase/migrations/202611160003_courses_lessons.sql

export const CHANNELS = { youtube: '유튜브', inflearn: '인프런', live: '실시간 수업', other: '기타' } as const;
export type Channel = keyof typeof CHANNELS;
// unlisted: 목록·검색에는 안 나오고, 열쇠가 든 링크를 받은 사람만 본다(기업교육·국비과정용). 202611160005
export const VISIBILITIES = { draft: '준비 중 (관리자와 강의 주인만)', unlisted: '링크 있는 사람만', public: '공개' } as const;
export type Visibility = keyof typeof VISIBILITIES;

export interface Course {
  id: string;
  slug: string;
  title: string;
  description: string;
  cover_url: string | null;
  channel: Channel;
  external_url: string | null;
  visibility: Visibility;
  owner_id: string | null; // 강의 주인(만든 사람). 관리자 또는 주인(강사)이 관리 — 202611160004·0005
  access_key: string; // 링크 공개용 열쇠
  org?: string; // 기관(업스테이지 · 멀티캠퍼스 …) — 202612060004
  starts_on?: string | null; // 과정 기간
  ends_on?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Lesson {
  id: string;
  course_id: string;
  number: number;
  title: string;
  guide_md: string;
  example_image_url: string | null;
  short_code: string | null;
  updated_at: string;
  day_id?: string | null; // 붙은 일자(노션 날짜 페이지). 없으면 일자 없는 강의 — 202612060004
  code?: string | null; // 화면 번호 M41
  day_position?: number;
}

export type CourseInput = Pick<Course, 'slug' | 'title' | 'description' | 'cover_url' | 'channel' | 'external_url' | 'visibility'>;
export type LessonInput = Pick<Lesson, 'title' | 'guide_md' | 'example_image_url' | 'short_code'>;
export type Parsed<T> = { ok: true; value: T } | { ok: false; errors: Record<string, string> };

type Fields = Record<string, unknown>;
const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim() : '');

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const SHORT_CODE_PATTERN = /^[a-z0-9]{3,16}$/;

// 비어 있으면 null, https 주소만 허용(javascript: 등 차단).
export function optionalHttpsUrl(value: unknown): { ok: true; value: string | null } | { ok: false } {
  const v = text(value);
  if (!v) return { ok: true, value: null };
  if (v.length > 500) return { ok: false };
  try {
    const url = new URL(v);
    if (url.protocol !== 'https:' || !url.hostname.includes('.')) return { ok: false };
    return { ok: true, value: url.href };
  } catch {
    return { ok: false };
  }
}

export function parseCourseInput(f: Fields): Parsed<CourseInput> {
  const errors: Record<string, string> = {};
  const slug = text(f.slug).toLowerCase();
  const title = text(f.title).replace(/\s+/g, ' ');
  const description = text(f.description);
  const channel = text(f.channel) as Channel;
  const visibility = text(f.visibility) as Visibility;
  const cover = optionalHttpsUrl(f.cover_url);
  const external = optionalHttpsUrl(f.external_url);

  if (slug.length < 2 || slug.length > 60 || !SLUG_PATTERN.test(slug)) errors.slug = '주소는 영문 소문자, 숫자와 하이픈(-)으로 2~60자. 예: python-basic';
  if (!title || [...title].length > 80) errors.title = '강의 이름은 1~80자로 적어주세요.';
  if ([...description].length > 2000) errors.description = '소개는 2000자까지 쓸 수 있어요.';
  if (!(channel in CHANNELS)) errors.channel = '채널을 골라주세요.';
  if (!(visibility in VISIBILITIES)) errors.visibility = '공개 범위를 골라주세요.';
  if (!cover.ok) errors.cover_url = '표지는 https:// 로 시작하는 이미지 주소만 넣을 수 있어요.';
  if (!external.ok) errors.external_url = '강의 링크는 https:// 로 시작하는 주소만 넣을 수 있어요.';
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { slug, title, description, channel, visibility, cover_url: cover.ok ? cover.value : null, external_url: external.ok ? external.value : null },
  };
}

export function parseLessonInput(f: Fields): Parsed<LessonInput> {
  const errors: Record<string, string> = {};
  const title = text(f.title).replace(/\s+/g, ' ');
  const guide = text(f.guide_md);
  const shortCode = text(f.short_code).toLowerCase();
  const image = optionalHttpsUrl(f.example_image_url);

  if (!title || [...title].length > 80) errors.title = '차시 제목은 1~80자로 적어주세요.';
  if (guide.length > 20000) errors.guide_md = '실습 안내는 20000자까지 쓸 수 있어요.';
  if (shortCode && !SHORT_CODE_PATTERN.test(shortCode)) errors.short_code = '짧은 코드는 영문 소문자와 숫자 3~16자. 예: py03';
  if (!image.ok) errors.example_image_url = '예시 이미지는 https:// 로 시작하는 주소만 넣을 수 있어요.';
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { title, guide_md: guide, short_code: shortCode || null, example_image_url: image.ok ? image.value : null } };
}

// 강의 이름으로 주소(slug) 후보를 만든다. 한글만 있으면 빈 값 → 직접 입력.
export function suggestSlug(title: string): string {
  return title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
}

// 번호 순으로 정렬된 차시에서 위/아래 이웃을 찾는다(순서 바꾸기).
export function neighborLesson<T extends { id: string; number: number }>(lessons: T[], id: string, direction: 'up' | 'down'): T | null {
  const sorted = [...lessons].sort((a, b) => a.number - b.number);
  const index = sorted.findIndex((l) => l.id === id);
  if (index < 0) return null;
  return sorted[direction === 'up' ? index - 1 : index + 1] ?? null;
}

export function nextLessonNumber(lessons: { number: number }[]): number {
  return lessons.reduce((max, l) => Math.max(max, l.number), 0) + 1;
}

// 학생에게 보낼 강의 링크. 링크 공개(unlisted)면 열쇠를 붙인다. 준비 중이면 null(아직 보낼 수 없음).
export function courseShareUrl(siteUrl: string, course: Pick<Course, 'slug' | 'visibility' | 'access_key'>): string | null {
  if (course.visibility === 'draft') return null;
  const url = new URL('/courses/' + course.slug, siteUrl);
  if (course.visibility === 'unlisted') url.searchParams.set('key', course.access_key);
  return url.href;
}

// 링크 열쇠 형식(16~32자 영문 소문자·숫자). 주소창에서 온 값을 함수에 넘기기 전에 거른다.
export function cleanAccessKey(value: unknown): string | null {
  return typeof value === 'string' && /^[a-z0-9]{16,32}$/.test(value) ? value : null;
}

// 학생용 페이지 주소. 링크 공개 강의는 열쇠를 다음 페이지로 계속 들고 다녀야 한다(HOME-02·03).
export function coursePath(slug: string, key: string | null, lessonNumber?: number): string {
  const path = '/courses/' + encodeURIComponent(slug) + (lessonNumber ? '/' + lessonNumber : '');
  return key ? `${path}?key=${encodeURIComponent(key)}` : path;
}

// 주소의 차시 번호(1~999). 숫자가 아니거나 0으로 시작하면 null → 404.
export function parseLessonNumber(value: string): number | null {
  return /^[1-9][0-9]{0,2}$/.test(value) ? Number(value) : null;
}

// 차시 짧은 링크 (SHARE-01·02): /p/py03. 링크 공개 강의는 열쇠를 붙여야 열린다.
export const SHORT_PREFIX_PATTERN = /^[a-z]{2,12}$/;

// from: 유입 경로 표시(SHARE-04, yt·inf·qr). 비우면 붙이지 않는다.
export function shortLinkPath(code: string, key: string | null, from = ''): string {
  const q = new URLSearchParams();
  if (key) q.set('key', key);
  if (from) q.set('from', from);
  const qs = q.toString();
  return '/p/' + encodeURIComponent(code) + (qs ? `?${qs}` : '');
}

// 공유용 전체 주소. 준비 중 강의는 학생이 못 여니 null.
export function shortLinkUrl(siteUrl: string, code: string, course: Pick<Course, 'visibility' | 'access_key'>, from = ''): string | null {
  if (course.visibility === 'draft') return null;
  return siteUrl.replace(/\/$/, '') + shortLinkPath(code, course.visibility === 'unlisted' ? course.access_key : null, from);
}

// 짧은 코드 한 번에 만들기: 접두어 + 두 자리 차시 번호(py01, py02 …). 이미 코드가 있는 차시는 건드리지 않는다.
export function suggestShortCodes(prefix: string, lessons: { id: string; number: number; short_code: string | null }[]): { id: string; code: string }[] {
  if (!SHORT_PREFIX_PATTERN.test(prefix)) return [];
  return lessons.filter((l) => !l.short_code).map((l) => ({ id: l.id, code: prefix + String(l.number).padStart(2, '0') }));
}
