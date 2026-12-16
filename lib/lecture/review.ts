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

// CLS-81 · 2026-12-16 사용자 「맨 첫장과 마지막장도 한번에 갈수있게 해주면 좋을듯」 — 혼자 넘겨 보기의 처음·끝·장 번호로 가기.
// 어느 장으로 가든 그 장의 첫 단계(0)부터 본다.
export function jumpReview(no: number, total: number) {
  const last = Math.max(1, Math.floor(total) || 1);
  const n = Number.isFinite(no) ? Math.round(no) : 1;
  return { page: Math.max(1, Math.min(last, n)), step: 0 };
}

/** 지금 자리에서 처음·이전·다음·끝을 누를 수 있는가. 웹교안은 단계까지 본다(마지막 장에 단계가 남았으면 다음은 된다) */
export function reviewEdges(deck: WebDeck | null | undefined, slides: readonly { slideNo: number; pdfPage?: number; content?: unknown }[], position: { page: number; step: number }, total: number) {
  const last = Math.max(1, Math.floor(total) || 1);
  const same = (p: { page: number; step: number }) => p.page === position.page && p.step === position.step;
  return {
    first: position.page > 1 || position.step > 0,
    prev: deck ? !same(moveReview(deck, slides, position, -1)) : position.page > 1,
    next: deck ? !same(moveReview(deck, slides, position, 1)) : position.page < last,
    last: position.page < last,
  };
}
