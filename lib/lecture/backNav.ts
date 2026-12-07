"use client";

// CLS-62b · 2026-12-07 사용자 「뒤로 가기를 누르면 다시 마이페이지로 가네」
// 학생 화면에서 창을 열거나 장을 건너뛰어도 브라우저 기록이 없어서 뒤로 가기가 페이지 밖으로 나갔다.
// Next 라우터가 쓰는 history.state(__NA 등)는 그대로 두고 우리 표시만 얹는다 — 없으면 Next가 새로 불러온다.

type Mark = { cfPage?: number; cfModal?: boolean; cfLive?: boolean };
const current = (): Record<string, unknown> => (typeof window !== "undefined" && window.history.state && typeof window.history.state === "object" ? window.history.state : {});

/** 지금 기록 칸에 「혼자 보던 이 장」(page) 또는 「강사 따라가기」(0)를 적는다 */
export function markPage(page: number) {
  window.history.replaceState({ ...current(), cfPage: page || undefined, cfLive: page ? undefined : true, cfModal: undefined }, "");
}
/** 새 기록 칸을 만든다(창 열기·장 건너뛰기) */
export function pushMark(mark: Mark) {
  window.history.pushState({ ...current(), cfPage: undefined, cfModal: undefined, cfLive: undefined, ...mark }, "");
}
/** 지금 기록 칸을 바꾼다(창 안에서 장으로 건너뛸 때 창 칸을 장 칸으로) */
export function replaceMark(mark: Mark) {
  window.history.replaceState({ ...current(), cfPage: undefined, cfModal: undefined, cfLive: undefined, ...mark }, "");
}
export const isModalEntry = () => current().cfModal === true;
