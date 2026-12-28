import type { Metadata } from 'next';
import { shareTabOf, tabMetadata } from '@/lib/share/tabs';
import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { authConfig, enabledOAuthProviders } from '@/lib/auth/config';
import { safeReturnPath } from '@/lib/auth/input';
import { currentUser } from '@/lib/supabase/server';
import LoginForm from './LoginForm';
import OAuthButtons from './OAuthButtons';
import WelcomeIntro from '@/components/auth/WelcomeIntro';
import PageContainer from '@/components/PageContainer';
import InAppNotice from '@/components/auth/InAppNotice';
import LoginView from '@/components/auth/LoginView';
import { APP_LABEL, detectInApp, externalOpenUrl } from '@/lib/auth/inApp';

export const dynamic = 'force-dynamic';
// 카카오톡이 로그인이 필요한 탭의 주소를 읽으면 여기로 온다. 가려던 탭의 미리보기를 보여 준다(SHARE-05)
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }): Promise<Metadata> {
  const next = (await searchParams).next, raw = Array.isArray(next) ? next[0] : next, tab = raw ? shareTabOf(safeReturnPath(raw)) : null;
  return tab ? tabMetadata(tab, '로그인 — ClassFlow') : { title: '로그인 — ClassFlow', robots: { index: false } };
}

const OAUTH_MESSAGES: Record<string, string> = {
  cancelled: '로그인을 취소했어요. 다시 시도하거나 다른 방법으로 로그인해주세요.',
  provider: '로그인을 완료하지 못했어요. 잠시 후 다시 시도하거나 다른 방법으로 로그인해주세요.',
  start: '로그인을 시작하지 못했어요. 잠시 후 다시 시도해주세요.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; link_error?: string; oauth_error?: string }>;
}) {
  const { next: rawNext, link_error, oauth_error } = await searchParams;
  const next = safeReturnPath(rawNext);
  if (await currentUser()) redirect(next);
  const configured = !!authConfig();
  const ua = (await headers()).get('user-agent');
  const device = detectInApp(ua);
  const allSocial = enabledOAuthProviders();
  // 앱 안 브라우저에서는 구글이 로그인을 막는다(403 disallowed_useragent) → 구글 단추를 빼고 네이버를 앞에(AUTH-07c)
  const social = device.inApp ? allSocial.filter((p) => p !== 'google') : allSocial;
  const site = authConfig()?.NEXT_PUBLIC_SITE_URL ?? 'https://class.yuniq-coding.shop';
  const pageUrl = new URL('/login?next=' + encodeURIComponent(next), site).href;
  const alert = oauth_error
    ? OAUTH_MESSAGES[oauth_error] ?? OAUTH_MESSAGES.provider
    : link_error
      ? '로그인 링크가 만료됐거나 다른 브라우저에서 열렸어요. 이 브라우저에서 다시 시도해주세요.'
      : null;

  return (
    <PageContainer width="narrow" className="py-20">
      {/* 처음 온 브라우저에는 로그인 전에 세 장짜리 소개를 먼저(2026-12-07) */}
      {/* 마을 배너를 눌러 온 사람은 이미 무엇인지 보고 왔으니 소개를 건너뛴다(AUTH-07d, 2026-12-23 사용자 결정) */}
      <WelcomeIntro skip={next === '/space' || next.startsWith('/space/') || device.inApp} />
      <LoginView inapp={device.inApp} os={device.os} />
      <p className="eyebrow">LOGIN</p>
      <h1 className="mt-3 text-2xl font-bold text-ink">로그인</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        처음이면 새 계정이 만들어져요. 유니크코딩 스토어 계정과 같은 계정이에요.
      </p>
      {alert && (
        <p role="alert" className="mt-6 rounded-xl border border-line-strong bg-cream px-4 py-3 text-sm text-ink-soft">
          {alert}
        </p>
      )}
      {device.inApp && device.app && (
        <InAppNotice appLabel={APP_LABEL[device.app]} os={device.os} openUrl={externalOpenUrl(device, pageUrl)}
          pageUrl={pageUrl} googleOn={allSocial.includes('google')} kakao={device.app === 'kakao'} />
      )}
      {social.length > 0 && (
        <>
          <OAuthButtons providers={social} next={next} />
          <div className="mt-8 flex items-center gap-3 text-xs text-mute" aria-hidden>
            <span className="h-px flex-1 bg-line" />또는 이메일로<span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}
      <LoginForm configured={configured} next={next} inApp={device.inApp} />
      <p className="mt-10 text-sm text-mute">
        <Link href="/" className="transition-colors hover:text-mocha">← 처음 화면으로</Link>
      </p>
    </PageContainer>
  );
}
