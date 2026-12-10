// 사이트 공통 너비 감싸개 (LAY-01 · 2026-12-10). 규칙과 여백 값은 app/globals.css의 「사이트 공통 너비」.
// - full(기본): 화면 전체 너비 + 반응형 양옆 여백. 머리글과 양쪽 끝이 맞는다.
// - read: 왼쪽 끝은 같고 글줄 폭만 제한(약관·긴 글·입력 양식).
// - narrow: 로그인처럼 작은 입력 카드 하나만 있는 화면. 가운데 정렬.
import type { ComponentPropsWithoutRef, ElementType } from "react";

export type PageWidth = "full" | "read" | "narrow";

const WIDTH: Record<PageWidth, string> = {
  full: "page-shell",
  read: "page-shell page-read",
  narrow: "page-shell page-narrow",
};

/** 다른 요소(예: 머리 줄 안쪽 div)에 같은 너비 규칙만 쓸 때 */
export const pageWidthClass = (width: PageWidth = "full") => WIDTH[width];

type Props<T extends ElementType> = { as?: T; width?: PageWidth } & Omit<ComponentPropsWithoutRef<T>, "as">;

export default function PageContainer<T extends ElementType = "main">({ as, width = "full", className, ...rest }: Props<T>) {
  const Tag: ElementType = as ?? "main";
  return <Tag className={`${WIDTH[width]}${className ? ` ${className}` : ""}`} {...rest} />;
}
