import type { MetadataRoute } from "next";

/** 홈 화면에 추가하는 웹 앱 정보(APP-01, 2026-12-28 사용자 「홈 화면 앱 만들기」). 아이콘을 누르면 주소창 없이 열린다 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "ClassFlow", short_name: "ClassFlow", lang: "ko",
    description: "강사와 학생이 같은 슬라이드에서 함께하는 수업. 마을에서 같이 공부하고 배움 오솔길에서 복습해요.",
    start_url: "/", scope: "/", display: "standalone", background_color: "#faf7f3", theme_color: "#262626", categories: ["education"],
    icons: [
      { src: "/brand/app-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/app-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/app-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // 아이콘을 길게 누르면 나오는 바로가기(안드로이드 · 컴퓨터)
    shortcuts: [{ name: "마을", url: "/space" }, { name: "내 강의실", url: "/me" }, { name: "배움 오솔길", url: "/practice" }],
  };
}
