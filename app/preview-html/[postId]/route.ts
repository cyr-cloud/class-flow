import { cleanAccessKey, parseLessonNumber, SLUG_PATTERN } from '@/lib/course/model';
import { isPostId } from '@/lib/gallery/model';
import { postHtmlForViewer } from '@/lib/gallery/store';
import { createUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

// 학생이 올린 HTML 결과물 보여 주기 (GAL-09).
// 이 HTML은 믿을 수 없는 코드다. 응답의 CSP `sandbox`(allow-same-origin 없음) 때문에
// 주소창으로 바로 열어도, 결과물 화면의 iframe으로 열어도 사이트와 다른 「이름 없는 출처」에서 돈다.
// → 사이트 쿠키·localStorage·Supabase 세션을 읽지 못하고, 사이트 API를 로그인한 채로 부르지 못한다.
const SANDBOX = 'sandbox allow-scripts allow-popups allow-forms allow-modals allow-downloads';
const HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Content-Security-Policy': `${SANDBOX}; frame-ancestors 'self'; form-action 'none'; base-uri 'none'`,
  'X-Frame-Options': 'SAMEORIGIN',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

function notFound(message = '결과물을 볼 수 없어요. 로그인했는지, 수업 링크가 맞는지 확인해 주세요.') {
  return new Response(`<!doctype html><meta charset="utf-8"><p style="font:15px sans-serif;padding:24px">${message}</p>`, { status: 404, headers: HEADERS });
}

export async function GET(request: Request, { params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;
  const url = new URL(request.url);
  const slug = url.searchParams.get('c') ?? '';
  const lesson = parseLessonNumber(url.searchParams.get('l') ?? '');
  const key = cleanAccessKey(url.searchParams.get('key'));
  if (!isPostId(postId) || !SLUG_PATTERN.test(slug) || !lesson) return notFound();
  const client = await createUserClient({ readOnly: true });
  const html = await postHtmlForViewer(client, slug, key, lesson, postId).catch(() => null);
  if (!html) return notFound();
  return new Response(html.content, { status: 200, headers: HEADERS });
}
