import Script from "next/script";

// 방문자 수 보기(GA4)를 구글 태그 관리자(GTM)로 붙인다(2026-12-03 사용자 요청 「하루에 몇 명이나 들어오는지」).
// GTM 컨테이너는 유니크코딩 계정의 class.yuniq-coding.shop(GTM-PRJC7XNV, 2026-12-04 만듦). 아이디는 페이지에 공개되는 값이라 코드에 둔다.
// Vercel 환경변수 NEXT_PUBLIC_GTM_ID가 있으면 그 값을 쓴다. 운영 주소(PROD_HOST)에서만 불러와 미리보기·로컬 방문은 세지 않는다.
// GA4 측정 ID(G-4F6TGGFW1L, 속성 「ClassFlow」)는 코드가 아니라 GTM 화면의 「Google 태그」에 넣었다. 사용자 제공 데이터(이메일 등) 수집은 꺼 두었다.
// 화면 이동은 GA4 향상된 측정(방문 기록 변경)이 센다.
export const GTM_DEFAULT = "GTM-PRJC7XNV";
export const PROD_HOST = "class.yuniq-coding.shop";
export const gtmId = (raw = process.env.NEXT_PUBLIC_GTM_ID ?? GTM_DEFAULT) => (raw && /^GTM-[A-Z0-9]{4,12}$/.test(raw.trim()) ? raw.trim() : null);

export default function GoogleTagManager() {
  const id = gtmId();
  if (!id) return null;
  return (
    <Script id="gtm" strategy="afterInteractive">
      {`if(location.hostname==='${PROD_HOST}')(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');`}
    </Script>
  );
}
