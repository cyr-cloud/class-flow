import type { NextConfig } from "next";

// 모든 응답에 붙이는 보안 헤더. 스크립트 CSP는 두지 않고 다른 사이트가 화면을 끼워 넣는 것만 막는다.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];

const nextConfig: NextConfig = {
  // Link-preview crawlers must receive lesson metadata in the initial head.
  htmlLimitedBots: /.*/,
  // HTML 결과물(GAL-09)은 파일 내용을 폼으로 보낸다 — 2MB 파일 + 폼 칸
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  distDir: process.env.CHAT_LOCAL_DATA ? '.next-chat' : '.next',
  // 이미지 최적화는 우리 정적 그림만. 학생이 올린 이미지(/api/image)는 최적화기에 넣지 않는다.
  images: { localPatterns: ["/illustrations/**", "/onboarding/**", "/media/**", "/home/**", "/ui/trail/**"].map((pathname) => ({ pathname, search: "" })) },
  async headers() {
    // /lectures/ 는 움직이는 교안 파일 — 실시간 수업 화면이 같은 사이트에서 끼워 넣으므로
    // 끼워 넣기 막는 두 줄만 빼고, 그 자리는 app/lectures 라우트가 «같은 사이트만 허용»으로 채운다 (CLS-44)
    const framing = new Set(["X-Frame-Options", "Content-Security-Policy"]);
    return [
      // /preview-html/ 은 학생이 올린 HTML(GAL-09) — 라우트가 sandbox·같은 사이트만 끼워 넣기 헤더를 직접 붙인다
      { source: "/((?!lectures/|preview-html/).*)", headers: securityHeaders },
      { source: "/lectures/:path*", headers: securityHeaders.filter((h) => !framing.has(h.key)) },
      // 교안 PDF(CLS-116)는 일자 화면이 같은 사이트에서 끼워 보여 준다. 다른 사이트는 그대로 막는다(같은 키는 뒤 규칙이 이긴다)
      { source: "/samples/guides/:file(.*\\.pdf)", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "Content-Security-Policy", value: "frame-ancestors 'self'" }] },
    ];
  },
  // 로컬 변환의 동적 파일 경로가 시험 자료/환경 파일을 배포 번들로 끌어들이지 않게 한다.
  outputFileTracingExcludes: {
    "/*": ["./.classflow/**", "./.env*", "./output/**", "./convert-server/**", "./chat-server/**", "./tests/**", "./scripts/**", "./*.pptx"],
  },
  // 샘플 교안·안내문·발표자 노트는 readFileSync로 경로를 만들어 읽는다.
  // Next가 그걸 추적하지 못해 배포 번들에서 빠지므로 직접 포함시킨다.
  outputFileTracingIncludes: {
    "/api/live/[sessionId]": ["./data/samples/**"],
    "/api/extract-quiz": ["./data/samples/*.json"],
    // 빈칸 놀이터 문제은행 그림(PRAC-08) — 로그인 회원만 이 route로 받는다
    "/api/practice/bank/img/[name]": ["./content/practice/img/*.webp"],
    "/api/practice/bank/data/[name]": ["./content/practice/data/*"],
  },
};

export default nextConfig;
