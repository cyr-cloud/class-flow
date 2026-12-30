// 「클래스플로우란?」 문서 목차 (2026-12-23 사용자 「왼쪽 사이드에 탭 만들어서 기능마다 설명 볼수있게 해줘야지, 클로드나 유명한 공식문서처럼」).
// 새 문서를 만들면 여기 한 줄만 더한다. 사이드바와 아래 「이전 · 다음」이 이 순서를 그대로 쓴다.
import { GUIDE_ZONES } from "@/lib/space/guide";

export interface DocLink { href: string; title: string }
export interface DocGroup { title: string; items: DocLink[] }

/** 존 이름 앞 이모지를 떼어 낸 이름 (🏘️ 마을 → 마을) */
export const zoneTitle = (label: string) => label.replace(/^\S+\s/, "");

export const DOC_NAV: DocGroup[] = [
  { title: "시작하기", items: [
    { href: "/about", title: "클래스플로우란?" },
    { href: "/about/faq", title: "자주 묻는 질문" },
  ] },
  { title: "학생", items: [
    { href: "/about/student/join", title: "수업에 들어오기" },
    { href: "/about/student/activities", title: "퀴즈와 참여 질문" },
    { href: "/about/student/labs", title: "실습과 결과물" },
    { href: "/about/student/day", title: "수업 페이지와 사후 설문" },
    { href: "/about/student/review", title: "내 강의실과 복습" },
  ] },
  { title: "배움 오솔길", items: [
    { href: "/about/practice", title: "배움 오솔길 쓰는 법" },
    { href: "/about/practice/subjects", title: "과목 목록" },
  ] },
  { title: "강사", items: [
    { href: "/about/teacher/apply", title: "강사 신청" },
    { href: "/about/teacher/course", title: "수업과 차시 만들기" },
    { href: "/about/teacher/live", title: "실시간 수업 진행" },
    { href: "/about/teacher/periods", title: "교시마다 PPT 바꾸기" },
    { href: "/about/teacher/questions", title: "퀴즈와 참여 질문 넣기" },
    { href: "/about/teacher/present", title: "전체화면 발표와 대본" },
    { href: "/about/teacher/survey", title: "사후 설문과 자료 공개" },
    { href: "/about/teacher/report", title: "수업 정리와 학생 리포트" },
    { href: "/about/teacher/team", title: "보조강사, 운영매니저와 함께하기" },
  ] },
  { title: "마을", items: [
    { href: "/about/village", title: "마을 시작하기" },
    ...GUIDE_ZONES.map((z) => ({ href: `/about/village/${z.id}`, title: zoneTitle(z.label) })),
    { href: "/about/village/anywhere", title: "어느 존에서나" },
  ] },
  { title: "보상", items: [
    { href: "/about/footprints", title: "발자국 얻는 법" },
    { href: "/about/footprints/spend", title: "발자국 쓰는 곳과 레벨" },
  ] },
];

export const DOC_FLAT: DocLink[] = DOC_NAV.flatMap((g) => g.items);

export function neighbors(href: string) {
  const i = DOC_FLAT.findIndex((d) => d.href === href);
  return { prev: i > 0 ? DOC_FLAT[i - 1] : null, next: i >= 0 && i < DOC_FLAT.length - 1 ? DOC_FLAT[i + 1] : null };
}

export function groupOf(href: string) {
  return DOC_NAV.find((g) => g.items.some((d) => d.href === href))?.title ?? "";
}
