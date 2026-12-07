import { nextWebStep, webPage, type WebDeck } from "./webDeck.ts";

// CLS-60 · 2026-12-07 사용자 「학생 페이지에서도 혼자 넘겨볼수있게 해야지 복습할땐」
// 실시간 저장소는 건드리지 않고 내 장·단계만 계산한다. 끼워 넣은 참여 장도 순서대로 지난다.
export function moveReview(deck: WebDeck, slides: readonly { slideNo: number; pdfPage?: number; content?: unknown }[], position: { page: number; step: number }, dir: number) {
  const slide = slides.find((s) => s.slideNo === position.page);
  const source = webPage(deck, slide?.pdfPage ?? position.page, !!slide?.content);
  const step = nextWebStep(deck, source, position.step, dir);
  if (step !== null) return { page: position.page, step };
  const total = slides.length || deck.steps.length;
  const page = Math.max(1, Math.min(total, position.page + (dir > 0 ? 1 : -1)));
  return page === position.page ? position : { page, step: 0 };
}
