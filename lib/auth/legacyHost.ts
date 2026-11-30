// 로그인은 NEXT_PUBLIC_SITE_URL 주소에서만 된다(OAuth·이메일 로그인이 출처를 검사한다).
// 도메인을 옮기기 전 주소로 들어온 사람이 로그인 버튼에서 403으로 막히지 않게 새 주소의 같은 화면으로 보낸다.
// 수업 화면(/teacher, /student)은 보내지 않는다 — 강사 권한이 주소별 localStorage에 있어서 잃어버린다.
export const LEGACY_HOST = 'class-flow-fawn.vercel.app';

/** 옮겨야 하면 새 주소, 아니면 null. 미리보기 배포·로컬은 그대로 둔다. */
export function canonicalLoginUrl(host: string | null, pathAndQuery: string, siteUrl: string): string | null {
  if (host?.toLowerCase() !== LEGACY_HOST) return null;
  const site = new URL(siteUrl);
  if (site.host === LEGACY_HOST) return null;
  const url = new URL(site.origin + pathAndQuery);
  // 강사 권한은 옛 주소에 남으므로, 로그인 뒤 새 주소의 강사 화면으로 돌려보내지 않는다.
  if (url.searchParams.get('next')?.startsWith('/teacher')) url.searchParams.delete('next');
  return url.href;
}
