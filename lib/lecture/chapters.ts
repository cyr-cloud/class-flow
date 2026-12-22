// 학생 장 목차(CLS-85)의 목록 만들기·찾기

export type Chapter = { no: number; title: string; lab?: number | null; quiz?: number };

/** 장 목록 — 교안(md)이 있으면 제목과 표시, 없으면 번호만.
 *  실습 진행 체크(progress)는 가이드 안 ⭕/❌ 버튼이라 퀴즈로 세지 않는다(CLS-98) */
export function chapterList(total: number, slides: { slideNo: number; title: string; kind?: string; labNo?: number | null; items?: { progress?: boolean }[] }[]): Chapter[] {
  const byNo = new Map(slides.map((s) => [s.slideNo, s]));
  return Array.from({ length: Math.max(0, total) }, (_, i) => {
    const s = byNo.get(i + 1);
    return { no: i + 1, title: s?.title ?? "", lab: s?.kind === "lab" ? s.labNo ?? null : null, quiz: s?.items?.filter((i) => !i?.progress).length ?? 0 };
  });
}

/** 찾기: 숫자면 그 장, 아니면 제목에 그 글자가 든 장 */
export function filterChapters(list: Chapter[], query: string): Chapter[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  if (/^\d+$/.test(q)) return list.filter((c) => String(c.no).startsWith(q));
  return list.filter((c) => c.title.toLowerCase().includes(q) || (c.lab != null && `실습 ${c.lab}`.includes(q)));
}
