import Script from "next/script";

// 방문자 수 보기(GA4)를 구글 태그 관리자(GTM)로 붙인다(2026-12-03 사용자 요청 「하루에 몇 명이나 들어오는지」).
// Vercel 환경변수 NEXT_PUBLIC_GTM_ID(GTM-로 시작)가 있을 때만 불러온다. 없으면 아무것도 넣지 않는다.
// GA4 측정 ID(G-…)는 코드가 아니라 GTM 화면의 「Google 태그」에 넣는다. 화면 이동은 GA4 향상된 측정(방문 기록 변경)이 센다.
export const gtmId = (raw = process.env.NEXT_PUBLIC_GTM_ID) => (raw && /^GTM-[A-Z0-9]{4,12}$/.test(raw.trim()) ? raw.trim() : null);

export default function GoogleTagManager() {
  const id = gtmId();
  if (!id) return null;
  return (
    <Script id="gtm" strategy="afterInteractive">
      {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');`}
    </Script>
  );
}
