// 움직이는 교안(HTML 웹교안)을 실시간 수업 슬라이드 자리에 띄울 때 쓰는 규칙 (CLS-44).
// 교안 파일은 content/lectures/<이름>/index.html 에 있고 /lectures/<이름>/ 주소로 같은 사이트에서 연다.
// 장마다 「클릭하면 하나씩」 단계 수(data-steps)가 있어, 강사 화살표가 단계를 먼저 넘기고 다 보이면 다음 장으로 간다.

export interface WebDeck {
  /** /lectures/<이름>/ — 같은 사이트 주소만 */
  url: string;
  title: string;
  /** 장마다 단계 수. 길이가 곧 웹교안 장 수 */
  steps: number[];
}

export const WEB_DECK_URL = /^\/lectures\/[a-z0-9][a-z0-9-]{0,60}\/$/;
const MAX_PAGES = 300;
const MAX_STEPS = 30;

/** 강사가 넣은 주소를 /lectures/<이름>/ 꼴로 맞춘다. 아니면 null */
export function webDeckUrl(input: unknown): string | null {
  if (typeof input !== "string") return null;
  let value = input.trim();
  try {
    // 전체 주소를 붙여 넣어도 경로만 쓴다 — 늘 이 사이트의 /lectures/ 에서 열리므로 다른 사이트로 새지 않는다
    if (/^https?:\/\//i.test(value)) value = new URL(value).pathname;
  } catch { return null; }
  value = value.replace(/[?#].*$/, "").replace(/index\.html$/, "");
  if (!value.endsWith("/")) value += "/";
  return WEB_DECK_URL.test(value) ? value : null;
}

/** 서버에 저장하기 전에 검사한다 */
export function cleanWebDeck(raw: unknown): WebDeck {
  const r = raw as Partial<WebDeck> | null;
  const url = webDeckUrl(r?.url);
  if (!r || !url || r.url !== url) throw new Error("움직이는 교안 주소를 확인해 주세요.");
  if (!Array.isArray(r.steps) || r.steps.length < 1 || r.steps.length > MAX_PAGES ||
    r.steps.some((n) => !Number.isInteger(n) || n < 0 || n > MAX_STEPS)) throw new Error("움직이는 교안 장 정보를 확인해 주세요.");
  const title = typeof r.title === "string" ? r.title.replace(/\s+/g, " ").trim().slice(0, 120) : "";
  return { url, title: title || "움직이는 교안", steps: [...r.steps] };
}

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** 교안 HTML에서 장 목록을 읽는다. <section class="s" data-title=".." data-steps="n"> */
export function parseWebDeckHtml(html: string): { title: string; slides: { title: string; steps: number }[] } {
  const title = decode(/<title>([^<]*)<\/title>/i.exec(html)?.[1]?.trim() ?? "");
  const slides: { title: string; steps: number }[] = [];
  for (const m of html.matchAll(/<section\b([^>]*)>/gi)) {
    const attrs = m[1];
    if (!/class="[^"]*\bs\b[^"]*"/.test(attrs)) continue;
    const t = /data-title="([^"]*)"/.exec(attrs)?.[1] ?? "";
    const steps = Number(/data-steps="(\d+)"/.exec(attrs)?.[1] ?? 0);
    slides.push({ title: decode(t).slice(0, 80) || `슬라이드 ${slides.length + 1}`, steps: Math.min(MAX_STEPS, steps) });
  }
  return { title, slides };
}

/** 지금 장이 웹교안 장이면 그 장 번호(1부터), 아니면 null(→ PDF로 보여 준다) */
export function webPage(deck: WebDeck | null | undefined, sourcePage: number, added: boolean): number | null {
  if (!deck || added || !Number.isInteger(sourcePage) || sourcePage < 1 || sourcePage > deck.steps.length) return null;
  return sourcePage;
}

/**
 * 강사가 → / ← 를 눌렀을 때 단계만 바꿀지.
 * 단계가 남았으면 새 단계 수를, 장을 넘겨야 하면 null을 준다.
 */
export function nextWebStep(deck: WebDeck | null | undefined, page: number | null, step: number, delta: number): number | null {
  if (!deck || page === null) return null;
  const max = deck.steps[page - 1] ?? 0;
  const now = Math.min(Math.max(0, Number.isInteger(step) ? step : 0), max);
  if (delta > 0 && now < max) return now + 1;
  if (delta < 0 && now > 0) return now - 1;
  return null;
}
