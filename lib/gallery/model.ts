// 결과물 갤러리 규칙 (GAL-01). DB(202611200001·0002)와 같은 규칙을 화면·API에서 먼저 확인한다.

export const MAX_IMAGES = 4;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 버킷 제한과 같다(장당 5MB, 줄인 뒤 기준)
export const MAX_ORIGINAL_BYTES = 20 * 1024 * 1024; // 브라우저가 줄이기 전 원본 한도
export const TITLE_MAX = 40;
export const BODY_MAX = 500;
export const GALLERY_BUCKET = 'gallery';

export type ImageExt = 'webp' | 'jpg' | 'png';
export const IMAGE_CONTENT_TYPE: Record<ImageExt, string> = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };

// 이미지 경로: "<user_id>/<무작위 이름>.<확장자>" — DB 검사와 같은 모양
export const IMAGE_PATH_PATTERN = /^[0-9a-f-]{36}\/[0-9a-z-]{8,64}\.(webp|jpg|png)$/;

// 파일 이름·브라우저가 알려 준 형식은 믿지 않고 앞부분 바이트로 진짜 형식을 본다.
export function detectImageType(bytes: Uint8Array): ImageExt | null {
  const at = (i: number, ...v: number[]) => v.every((x, k) => bytes[i + k] === x);
  if (bytes.length >= 12 && at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return 'webp';
  if (bytes.length >= 8 && at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'png';
  if (bytes.length >= 3 && at(0, 0xff, 0xd8, 0xff)) return 'jpg';
  return null;
}

export function isOwnImagePath(path: unknown, userId: string): path is string {
  return typeof path === 'string' && IMAGE_PATH_PATTERN.test(path) && path.startsWith(userId + '/');
}

export function galleryImageUrl(supabaseUrl: string, path: string): string {
  return `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/${GALLERY_BUCKET}/${path}`;
}

// 영상 (GAL-12): 프롬프트 따라 하기에서만, 결과물 하나에 하나. 버킷 gallery-video(30MB · mp4/webm)와 같은 규칙.
export const GALLERY_VIDEO_BUCKET = 'gallery-video';
export const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
export const MAX_VIDEO_SECONDS = 60;
export const VIDEO_EXT: Record<string, 'mp4' | 'webm'> = { 'video/mp4': 'mp4', 'video/webm': 'webm' };
export function isOwnVideoPath(path: unknown, userId: string): path is string {
  return typeof path === 'string' && /^[0-9a-f-]{36}\/[0-9a-z-]{8,64}\.(mp4|webm)$/.test(path) && path.startsWith(userId + '/');
}
export function galleryVideoUrl(supabaseUrl: string, path: string): string {
  return `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/${GALLERY_VIDEO_BUCKET}/${path}`;
}
// 파일 앞부분: mp4는 4번째 바이트부터 "ftyp", webm은 1A 45 DF A3
export function isVideoHead(b: Uint8Array, ext: 'mp4' | 'webm'): boolean {
  const want = ext === 'mp4' ? [0x66, 0x74, 0x79, 0x70] : [0x1a, 0x45, 0xdf, 0xa3], at = ext === 'mp4' ? 4 : 0;
  return b.length >= at + 4 && want.every((v, i) => b[at + i] === v);
}

export const MAX_LINKS = 3;
export const LINK_MAX = 500;

// 결과물 링크 한 개 검사 (GAL-01c). "github.com/..."처럼 주소만 적으면 https://를 붙여 준다.
// http://는 받지 않는다(DB도 https만). 결과는 브라우저가 정리한 주소(URL.href).
export function parseLink(raw: unknown): { ok: true; value: string } | { ok: false; message: string } {
  let v = typeof raw === 'string' ? raw.trim() : '';
  if (!v) return { ok: false, message: '링크를 적어주세요.' };
  if (/^http:\/\//i.test(v)) return { ok: false, message: 'https://로 시작하는 주소만 넣을 수 있어요.' };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = 'https://' + v;
  try {
    const url = new URL(v);
    if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username || url.password) throw new Error();
    if (url.href.length > LINK_MAX) return { ok: false, message: `링크는 ${LINK_MAX}자까지예요.` };
    if (/\s/.test(url.href)) throw new Error();
    return { ok: true, value: url.href };
  } catch {
    return { ok: false, message: '주소 모양이 아니에요. 예: https://github.com/내아이디/프로젝트' };
  }
}

// 링크 미리보기에 보여 줄 짧은 이름: 도메인 + 경로 앞부분
export function linkLabel(href: string): string {
  try {
    const u = new URL(href);
    const path = u.pathname === '/' ? '' : u.pathname.replace(/\/$/, '');
    const text = u.hostname.replace(/^www\./, '') + path;
    return text.length > 48 ? text.slice(0, 47) + '…' : text;
  } catch {
    return href;
  }
}

export interface PostInput { title: string; body: string; images: string[]; links: string[] }

// HTML 결과물 (GAL-09). 파일 한 개, 2MB까지. 학생이 만든 HTML은 믿을 수 없는 코드라
// 화면에는 sandbox(같은 출처 권한 없음)로만 띄운다 — htmlPreviewPath·app/preview-html.
export const HTML_MAX_BYTES = 2 * 1024 * 1024;
export const HTML_NAME_MAX = 120;
export interface HtmlFile { name: string; content: string }

export function parseHtmlFile(name: unknown, content: unknown): { ok: true; value: HtmlFile } | { ok: false; message: string } {
  const n = typeof name === 'string' ? name.replace(/[\\/]/g, '').trim() : '';
  const c = typeof content === 'string' ? content : '';
  if (!n || !c) return { ok: false, message: 'HTML 파일을 골라 주세요.' };
  if (!/\.html?$/i.test(n)) return { ok: false, message: '.html 파일만 올릴 수 있어요.' };
  if ([...n].length > HTML_NAME_MAX) return { ok: false, message: '파일 이름이 너무 길어요. 짧게 바꿔 주세요.' };
  if (new TextEncoder().encode(c).length > HTML_MAX_BYTES) return { ok: false, message: 'HTML 파일은 2MB까지예요.' };
  if (c.includes('\u0000') || !/<[a-z!]/i.test(c)) return { ok: false, message: 'HTML 파일이 아닌 것 같아요. 브라우저로 열리는 .html 파일을 올려 주세요.' };
  return { ok: true, value: { name: n, content: c } };
}

// 미리보기 주소. 같은 사이트 주소지만 응답에 CSP sandbox가 붙어 따로 떨어진 출처로 열린다.
export function htmlPreviewPath(slug: string, key: string | null, lesson: number, postId: string): string {
  const q = new URLSearchParams({ c: slug, l: String(lesson) });
  if (key) q.set('key', key);
  return `/preview-html/${postId}?${q.toString()}`;
}

// 올리기 입력 검사. 이미지(0~4)·링크(0~3) 중 하나는 꼭 있어야 한다.
export function parsePostInput(f: { title?: unknown; body?: unknown; images?: unknown; links?: unknown }, userId: string, opts: { hasHtml?: boolean } = {}):
  { ok: true; value: PostInput } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const title = typeof f.title === 'string' ? f.title.replace(/\s+/g, ' ').trim() : '';
  const body = typeof f.body === 'string' ? f.body.replace(/\r\n/g, '\n').trim() : '';
  const images = Array.isArray(f.images) ? f.images : [];
  const rawLinks = (Array.isArray(f.links) ? f.links : []).filter((l) => !(typeof l === 'string' && !l.trim()));
  if (!title) errors.title = '제목을 적어주세요.';
  else if ([...title].length > TITLE_MAX) errors.title = `제목은 ${TITLE_MAX}자까지예요.`;
  if ([...body].length > BODY_MAX) errors.body = `소개는 ${BODY_MAX}자까지예요.`;
  if (images.length > MAX_IMAGES) errors.images = `이미지는 ${MAX_IMAGES}장까지예요.`;
  else if (new Set(images).size !== images.length || !images.every((p) => isOwnImagePath(p, userId))) errors.images = '이미지를 다시 올려주세요.';
  const links: string[] = [];
  if (rawLinks.length > MAX_LINKS) errors.links = `링크는 ${MAX_LINKS}개까지예요.`;
  else for (const [i, raw] of rawLinks.entries()) {
    const r = parseLink(raw);
    if (!r.ok) { errors[`links.${i}`] = r.message; errors.links ??= r.message; }
    else if (!links.includes(r.value)) links.push(r.value);
  }
  // 이미지·링크 없이 글만 올려도 된다. 그때는 소개가 비어 있으면 안 된다(DB posts_has_content와 같은 규칙).
  if (!opts.hasHtml && images.length === 0 && rawLinks.length === 0 && !body && !errors.body) errors.body = '글만 올릴 때는 소개를 적어주세요.';
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { title, body, images: images as string[], links } };
}

// 차시 결과물 목록 (GAL-02): 최신순/인기순 + 더 보기. 주소(?sort=&page=)에 담아 새로고침·공유해도 같은 목록이 보인다.
export const PAGE_SIZE = 24;
export const MAX_PAGE = 10; // 한 화면에 240개까지. 그 이상은 "더 보기"를 숨긴다.
export type PostSort = 'new' | 'popular';

export function parseListQuery(sort: unknown, page: unknown): { sort: PostSort; page: number } {
  const s = Array.isArray(sort) ? sort[0] : sort;
  const p = Array.isArray(page) ? page[0] : page;
  const n = typeof p === 'string' && /^[1-9][0-9]{0,2}$/.test(p) ? Number(p) : 1;
  return { sort: s === 'popular' ? 'popular' : 'new', page: Math.min(n, MAX_PAGE) };
}

// 기본값(최신순·1쪽)은 주소에서 뺀다. lessonPath는 coursePath(slug, key, 차시) 결과(열쇠가 있으면 ?key= 포함).
export function postListPath(lessonPath: string, sort: PostSort, page = 1): string {
  const params = [sort === 'popular' ? 'sort=popular' : '', page > 1 ? `page=${page}` : ''].filter(Boolean).join('&');
  if (!params) return lessonPath;
  return lessonPath + (lessonPath.includes('?') ? '&' : '?') + params;
}

// 여러 쪽을 이어 붙일 때 그 사이에 새 글이 올라오면 같은 글이 두 번 나올 수 있다 → id로 한 번만.
export function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((x) => (seen.has(x.id) ? false : (seen.add(x.id), true)));
}

// 결과물 상세 (GAL-상세): /courses/[강의]/[차시]/posts/[id]. /p/는 SHARE-01 짧은 링크용으로 비워 둔다.
const POST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function isPostId(value: string): boolean {
  return POST_ID.test(value);
}

// lessonPath(열쇠 포함 가능) 뒤에 /posts/id를 붙인다. 열쇠(?key=)는 그대로 뒤에 둔다.
export function postPath(lessonPath: string, id: string): string {
  const [path, query] = lessonPath.split('?');
  return `${path}/posts/${id}` + (query ? `?${query}` : '');
}

// 댓글 (GAL-04): 한 단계, 300자. DB comments.body 규칙(1~300자, 앞뒤 공백 없음)과 같다.
export const COMMENT_MAX = 300;
export function parseComment(value: unknown): { ok: true; value: string } | { ok: false; message: string } {
  const body = typeof value === 'string' ? value.replace(/\r\n/g, '\n').trim() : '';
  if (!body) return { ok: false, message: '댓글을 적어주세요.' };
  if ([...body].length > COMMENT_MAX) return { ok: false, message: `댓글은 ${COMMENT_MAX}자까지예요.` };
  return { ok: true, value: body };
}

// 도배 방지 (GAL-07): 한 사람이 한 차시에 하루(한국 시간 자정 기준) 3개까지. 지운 것도 센다. DB create_post가 같은 수로 막는다.
export const DAILY_POST_LIMIT = 3;
export function postsLeftToday(postedToday: number): number {
  return Math.max(DAILY_POST_LIMIT - Math.max(postedToday, 0), 0);
}

// 신고 (GAL-06): 사유는 DB reports.reason과 같은 다섯 가지. 서로 다른 3명이 신고하면 자동 숨김.
export const REPORT_REASONS = [
  { value: 'spam', label: '스팸과 광고' },
  { value: 'abuse', label: '욕설과 괴롭힘' },
  { value: 'privacy', label: '개인정보 노출' },
  { value: 'copyright', label: '저작권 침해' },
  { value: 'other', label: '기타' },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]['value'];
export const REPORT_DETAIL_MAX = 300;
export const REPORT_HIDE_AT = 3;

export function reportReasonLabel(value: string): string {
  return REPORT_REASONS.find((r) => r.value === value)?.label ?? value;
}

export function parseReport(input: { target: unknown; reason: unknown; detail?: unknown }):
  { ok: true; value: { target: 'post' | 'comment'; reason: ReportReason; detail: string } } | { ok: false; message: string } {
  if (input.target !== 'post' && input.target !== 'comment') return { ok: false, message: '잘못된 요청입니다.' };
  const reason = REPORT_REASONS.find((r) => r.value === input.reason)?.value;
  if (!reason) return { ok: false, message: '신고 사유를 골라주세요.' };
  const detail = typeof input.detail === 'string' ? input.detail.replace(/\r\n/g, '\n').trim() : '';
  if ([...detail].length > REPORT_DETAIL_MAX) return { ok: false, message: `자세한 내용은 ${REPORT_DETAIL_MAX}자까지예요.` };
  if (reason === 'other' && !detail) return { ok: false, message: '기타를 골랐다면 무엇이 문제인지 적어주세요.' };
  return { ok: true, value: { target: input.target, reason, detail } };
}
