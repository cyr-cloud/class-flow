import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { authConfig } from '@/lib/auth/config';
import { authCookieOptions } from '@/lib/auth/cookies';
import { canonicalLoginUrl } from '@/lib/auth/legacyHost';

// 로그인이 필요한 화면과 강의 페이지(관리자 미리보기·만료 토큰 방지)에서만 Supabase 세션을 갱신한다. 실시간 수업 화면(/teacher, /student)은 건드리지 않는다.
export async function proxy(request: NextRequest) {
  const config = authConfig();
  if (!config) return NextResponse.next();
  if (request.nextUrl.pathname === '/login') {
    const moved = canonicalLoginUrl(request.headers.get('host'), request.nextUrl.pathname + request.nextUrl.search, config.NEXT_PUBLIC_SITE_URL);
    if (!moved) return NextResponse.next();
    const redirect = NextResponse.redirect(moved, 307);
    redirect.headers.set('Cache-Control', 'private, no-store');
    return redirect;
  }
  let response = NextResponse.next({ request });
  const client = createServerClient(config.NEXT_PUBLIC_SUPABASE_URL, config.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: authCookieOptions(config),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await client.auth.getUser();
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = { matcher: ['/login', '/me/:path*', '/admin/:path*', '/ops/:path*', '/api/admin/:path*', '/courses/:path*', '/p/:path*', '/invite/:path*', '/space', '/space/:path*'] };
