import FeedbackLink from "@/components/FeedbackLink";
import type { Metadata, Viewport } from "next";
import { Geist_Mono, Noto_Sans_KR } from "next/font/google";
import AppHeader from "@/components/AppHeader";
import { FAMILY } from "@/lib/family";
import InstallApp from "@/components/pwa/InstallApp";
import AuthKeepAlive from "@/components/AuthKeepAlive";
import SiteBanner from "@/components/notices/SiteBanner";
import GoogleTagManager from "@/components/analytics/GoogleTagManager";
import LoginDoneTracker from "@/components/auth/LoginDoneTracker";
import RaceResultNotice from "@/components/space/RaceResultNotice";
import { siteBase } from "@/lib/share/meta";
import "./globals.css";

// 한글이 본문의 대부분이라 한글 자체가 좋은 산세리프를 본문 서체로 쓴다.
const sansKr = Noto_Sans_KR({
  variable: "--font-sans-kr",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: siteBase(process.env.NEXT_PUBLIC_SITE_URL),
  title: "ClassFlow — 보여주는 수업에서, 함께하는 수업으로",
  description: "AI 퀴즈, 실시간 참여, 실습 공유까지. 강사와 학생이 같은 슬라이드에서 함께하는 수업을 시작하세요.",
  // 아이폰에서 홈 화면에 추가했을 때의 이름과 전체 화면(APP-01)
  applicationName: "ClassFlow",
  appleWebApp: { capable: true, title: "ClassFlow", statusBarStyle: "default" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "ClassFlow",
    title: "ClassFlow — 보여주는 수업에서, 함께하는 수업으로",
    description: "AI 퀴즈 · 실시간 참여 · 실습 공유. 가입 없이 샘플 수업을 체험해 보세요.",
    images: [{ url: "/classflow-share.png", width: 1672, height: 941, alt: "ClassFlow — AI 퀴즈, 실시간 참여, 실습 공유" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ClassFlow — 보여주는 수업에서, 함께하는 수업으로",
    description: "AI 퀴즈 · 실시간 참여 · 실습 공유",
    images: ["/classflow-share.png"],
  },
};

/** 휴대폰 위쪽 띠 색을 머리말과 맞춘다(APP-01) */
export const viewport: Viewport = { themeColor: "#262626" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${sansKr.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <GoogleTagManager />
        <LoginDoneTracker />
        <AppHeader />
        <AuthKeepAlive />
        <SiteBanner />
        {/* 본문이 짧은 화면에서도 저작권 줄이 바닥에 붙도록 flex-1 */}
        <div className="flex-1">{children}</div>
        {/* 드래곤 경마장에 걸어 둔 판의 결과 창: 마을 어느 존이든, 사이트 다른 화면이든 끝나면 가운데에 뜬다(GAME-221) */}
        <RaceResultNotice />
        <footer className="mt-12 border-t border-line px-6 py-6 text-center text-xs text-mute">
          © {new Date().getFullYear()} YuniqCoding
          <span className="mx-2">·</span><a href="/terms" className="hover:text-mocha">이용약관</a>
          <span className="mx-2">·</span><a href="/privacy" className="hover:text-mocha">개인정보처리방침</a>
          <FeedbackLink />
          <InstallApp />
          <p className="mt-3 break-keep">
            유코가 만든 다른 곳
            {FAMILY.map((s) => <span key={s.id}>{" "}<span className="mx-2">·</span><a href={s.url} target="_blank" rel="noopener" className="whitespace-nowrap font-semibold text-mocha-deep underline-offset-2 hover:underline">{s.name} ↗</a></span>)}
          </p>
        </footer>
      </body>
    </html>
  );
}
