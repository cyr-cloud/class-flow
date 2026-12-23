// 앱 안 브라우저 알아보기 (AUTH-07a, 2026-12-23 사용자 결정 「로그인 이탈부터」 → 방안 A).
// 카톡·인스타·스레드·페이스북 같은 앱 안 브라우저(WebView)에서는 구글이 로그인을 막는다(403 disallowed_useragent).
// GA4(2026-11-25~12-22): 방문자 30%가 Android Webview·Safari in-app이었다.
// 브라우저 이름(User-Agent)만 보고 판단하며, 판단 결과는 어디에도 저장·전송하지 않는다(GA4에는 참거짓·고정 낱말만).

export type InAppApp = 'kakao' | 'instagram' | 'facebook' | 'threads' | 'line' | 'naver' | 'daum' | 'webview';
export type DeviceOs = 'android' | 'ios' | 'other';
export interface InAppInfo { inApp: boolean; os: DeviceOs; app: InAppApp | null }

const APPS: [RegExp, InAppApp][] = [
  [/KAKAOTALK/i, 'kakao'],
  [/Barcelona/, 'threads'], // 스레드 앱은 User-Agent에 Barcelona가 들어간다
  [/Instagram/i, 'instagram'],
  [/FBAN|FBAV|FB_IAB|FBIOS/, 'facebook'],
  [/\bLine\//i, 'line'],
  [/NAVER\(inapp/i, 'naver'],
  [/DaumApps|DaumDevice/i, 'daum'],
];

export function deviceOs(ua: string): DeviceOs {
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  return 'other';
}

export function detectInApp(ua: string | null | undefined): InAppInfo {
  const s = (ua ?? '').slice(0, 1024);
  const os = deviceOs(s);
  for (const [re, app] of APPS) if (re.test(s)) return { inApp: true, os, app };
  // 이름을 밝히지 않는 앱 안 브라우저: 안드로이드 WebView는 「; wv)」, 아이폰 WKWebView는 「Safari/」 글자가 없다
  if (os === 'android' && /;\s*wv\)/.test(s)) return { inApp: true, os, app: 'webview' };
  if (os === 'ios' && /AppleWebKit/i.test(s) && !/Safari\//i.test(s)) return { inApp: true, os, app: 'webview' };
  return { inApp: false, os, app: null };
}

/**
 * 시스템 브라우저(크롬·사파리)로 같은 주소를 여는 링크. 자동으로 넘길 방법이 없으면 null(아이폰의 카톡 밖 앱들).
 * - 카카오톡: 안드로이드·아이폰 모두 kakaotalk://web/openExternal (카톡이 기본 브라우저로 연다)
 * - 안드로이드 그 밖의 앱: intent:// 로 크롬을 연다(크롬이 없으면 browser_fallback_url로 그대로 남는다)
 */
export function externalOpenUrl(info: InAppInfo, url: string): string | null {
  if (!info.inApp) return null;
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (info.app === 'kakao') return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u.href);
  if (info.os === 'android') {
    const rest = u.host + u.pathname + u.search + u.hash.replace(/#/g, '%23');
    return `intent://${rest}#Intent;scheme=${u.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`;
  }
  return null;
}

/** 안내 글에 쓸 앱 이름 */
export const APP_LABEL: Record<InAppApp, string> = {
  kakao: '카카오톡', instagram: '인스타그램', facebook: '페이스북', threads: '스레드', line: '라인', naver: '네이버 앱', daum: '다음 앱', webview: '앱',
};
