// 움직이는 교안(HTML 웹교안)을 실시간 수업 슬라이드 자리에 띄울 때 쓰는 규칙 (CLS-44).
// 교안 파일은 content/lectures/<이름>/index.html 에 있고 /lectures/<이름>/ 주소로 같은 사이트에서 연다.
// 장마다 「클릭하면 하나씩」 단계 수(data-steps)가 있어, 강사 화살표가 단계를 먼저 넘기고 다 보이면 다음 장으로 간다.

import type { SurveyContent, SurveyDisplay } from "./survey.ts";
import { cleanForm, type FormContent, type FormItem } from "./reviewForm.ts";
import { cleanSurvey } from "./survey.ts";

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
export function parseWebDeckHtml(html: string): { title: string; slides: { title: string; steps: number }[]; parts: unknown } {
  const title = decode(/<title>([^<]*)<\/title>/i.exec(html)?.[1]?.trim() ?? "");
  const slides: { title: string; steps: number }[] = [];
  for (const m of html.matchAll(/<section\b([^>]*)>/gi)) {
    const attrs = m[1];
    if (!/class="[^"]*\bs\b[^"]*"/.test(attrs)) continue;
    const t = /data-title="([^"]*)"/.exec(attrs)?.[1] ?? "";
    const steps = Number(/data-steps="(\d+)"/.exec(attrs)?.[1] ?? 0);
    slides.push({ title: decode(t).slice(0, 80) || `슬라이드 ${slides.length + 1}`, steps: Math.min(MAX_STEPS, steps) });
  }
  return { title, slides, parts: parseWebParts(html) };
}

/** 교안 HTML에서 장마다 강의 대본(<template class="notes">)을 읽는다. 배열 순서 = 웹교안 장 위치(1부터면 [0]) */
export function parseWebDeckNotes(html: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/gi)) {
    if (!/class="[^"]*\bs\b[^"]*"/.test(m[1])) continue;
    const t = /<template class="notes">([\s\S]*?)<\/template>/i.exec(m[2])?.[1] ?? "";
    out.push(decode(t).trim());
  }
  return out;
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

// ── 참여 장 (CLS-45) ────────────────────────────────────────────────
// 교안 HTML 안의 <script type="application/json" id="classflow"> 에 장 번호별로 적는다.
//   { "5":  { "after": [ { "type": "wordcloud", "prompt": "..." },
//                        { "type": "survey", "display": "bar", "prompt": "...", "options": ["..",".."], "multiple": false } ] },
//     "24": { "quiz": [ { "q": "...", "o": ["..",".."], "a": [1] } ] },
//     "12": { "lab": 1 } }
// after  = 그 장 바로 뒤에 끼우는 워드클라우드·설문 장(학생이 실제로 답한다)
// quiz   = 그 장을 퀴즈 장으로 — 학생이 고르고 강사가 정답을 연다
// lab    = 그 장을 실습 장으로 — 학생이 결과물을 올린다

export type WebAfter = { type: "wordcloud"; prompt: string } | { type: "survey"; display: SurveyDisplay; prompt: string; options: string[]; multiple: boolean; private?: boolean }
  /** CLS-109 복습폼 — 한 장에 여러 문항, 학생이 혼자 풀어 제출 */
  | { type: "form"; prompt: string; items: FormItem[] };
/** p = 실습 진행 체크(CLS-58) — 정답 없이 「Step 몇까지 했는지」 하나를 고른다 */
export interface WebQuiz { q: string; o: string[]; a: number[]; p?: boolean }
export interface WebPart { after?: WebAfter[]; quiz?: WebQuiz[]; lab?: number }
export type WebParts = Record<string, WebPart>;

/** 서버에 넣기 전에 검사한다. 모르는 칸은 버리고, 틀린 값이 있으면 그 장 전체를 알려 준다 */
export function cleanWebParts(raw: unknown, pages: number): WebParts {
  if (raw === undefined || raw === null) return {};
  if (typeof raw !== "object" || Array.isArray(raw)) throw new Error("교안 참여 정보를 확인해 주세요.");
  const out: WebParts = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const page = Number(key);
    if (!Number.isInteger(page) || page < 1 || page > pages) throw new Error(`교안 참여 정보의 장 번호(${key})를 확인해 주세요.`);
    const v = value as Record<string, unknown>;
    if (!v || typeof v !== "object") continue;
    const part: WebPart = {};
    if (Array.isArray(v.after)) {
      if (v.after.length > 5) throw new Error(`${page}장 뒤에는 참여 장을 다섯 개까지 넣을 수 있어요.`);
      part.after = v.after.map((a: Record<string, unknown>, i) => {
        if (a?.type === "wordcloud") {
          if (typeof a.prompt !== "string" || !a.prompt.trim() || a.prompt.length > 160) throw new Error(`${page}장 뒤 워드클라우드 질문을 확인해 주세요.`);
          return { type: "wordcloud" as const, prompt: a.prompt.trim() };
        }
        if (a?.type === "survey") {
          const s = cleanSurvey({ id: `x${i}`, type: "survey", prompt: a.prompt as string, display: a.display as SurveyDisplay,
            options: Array.isArray(a.options) ? a.options as string[] : [], multiple: a.multiple === true, private: a.private === true });
          return { type: "survey" as const, display: s.display, prompt: s.prompt, options: s.options, multiple: s.multiple, ...(s.private ? { private: true } : {}) };
        }
        if (a?.type === "form") {
          const f = cleanForm({ id: `x${i}`, type: "form", prompt: a.prompt as string, items: a.items as FormItem[] });
          return { type: "form" as const, prompt: f.prompt, items: f.items };
        }
        throw new Error(`${page}장 뒤 참여 장 종류를 확인해 주세요.`);
      });
    }
    if (Array.isArray(v.quiz)) {
      if (v.quiz.length > 10) throw new Error(`${page}장 퀴즈는 열 개까지 넣을 수 있어요.`);
      part.quiz = v.quiz.map((q: Record<string, unknown>) => {
        const question = typeof q?.q === "string" ? q.q.trim().slice(0, 300) : "";
        const options = Array.isArray(q?.o) ? (q.o as unknown[]).filter((o): o is string => typeof o === "string" && !!o.trim()).map((o) => o.trim().slice(0, 200)) : [];
        // 실습 진행 체크(p)는 Step마다 보기 둘(막힘 · 끝)이라 Step 20개(보기 41개)까지 — 2026-12-21 「Step 4개 제한」 풀기
        if (!question || options.length < 2 || options.length > (q.p === true ? 41 : 9)) throw new Error(`${page}장 퀴즈 문항을 확인해 주세요.`);
        const answers = [...new Set(Array.isArray(q.a) ? q.a as number[] : [])].filter((n) => Number.isInteger(n) && n >= 0 && n < options.length).sort((x, y) => x - y);
        return q.p === true ? { q: question, o: options, a: [], p: true } : { q: question, o: options, a: answers };
      });
    }
    if (v.lab !== undefined) {
      if (!Number.isInteger(v.lab) || (v.lab as number) < 0 || (v.lab as number) > 99) throw new Error(`${page}장 실습 번호를 확인해 주세요.`);
      part.lab = v.lab as number;
    }
    if (part.after?.length || part.quiz?.length || part.lab !== undefined) out[String(page)] = part;
  }
  return out;
}

/** 교안 HTML에서 참여 정보를 꺼낸다. 없으면 빈 값 */
export function parseWebParts(html: string): unknown {
  const m = /<script[^>]*type="application\/json"[^>]*id="classflow"[^>]*>([\s\S]*?)<\/script>/i.exec(html)
    ?? /<script[^>]*id="classflow"[^>]*type="application\/json"[^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (!m) return {};
  try { return JSON.parse(m[1]); } catch { throw new Error("교안의 참여 정보(JSON)를 읽지 못했어요."); }
}

/** 참여 장 ID — 같은 교안을 다시 읽어도 같아야 학생 응답이 이어진다 */
export const webAfterId = (page: number, index: number) => `web-p${String(page).padStart(3, "0")}-a${index + 1}`;
export const webQuizId = (page: number, index: number) => `web-p${String(page).padStart(3, "0")}-q${index + 1}`;

/** 웹교안 장 + 끼워 넣은 참여 장으로 수업 장 목록을 만든다 */
export function buildWebSlides(steps: number[], titles: string[], parts: WebParts) {
  const slides: {
    slideNo: number; pdfPage?: number; title: string; kind: "normal" | "quiz" | "lab"; labNo: number | null; boardId: null;
    items: { id: string; slideNo: number; no: number; question: string; options: string[]; answers: number[]; progress?: boolean }[];
    content?: SurveyContent | FormContent | { id: string; type: "wordcloud"; prompt: string };
  }[] = [];
  steps.forEach((_, i) => {
    const page = i + 1;
    const part = parts[String(page)] ?? {};
    const slideNo = slides.length + 1;
    const raw = titles[i];
    const title = typeof raw === "string" && raw.trim() ? raw.replace(/\s+/g, " ").trim().slice(0, 80) : `슬라이드 ${page}`;
    const items = (part.quiz ?? []).map((q, n) => ({ id: webQuizId(page, n), slideNo, no: n + 1, question: q.q, options: q.o, answers: q.a, ...(q.p ? { progress: true } : {}) }));
    slides.push({ slideNo, pdfPage: page, title, boardId: null, items,
      kind: part.lab !== undefined ? "lab" : items.length ? "quiz" : "normal", labNo: part.lab ?? null });
    (part.after ?? []).forEach((a, n) => {
      const id = webAfterId(page, n);
      slides.push({ slideNo: slides.length + 1, title: a.prompt.slice(0, 80), kind: "normal", labNo: null, boardId: null, items: [],
        content: a.type === "wordcloud" ? { id, type: "wordcloud", prompt: a.prompt } : a.type === "form" ? { id, type: "form", prompt: a.prompt, items: a.items } : { id, type: "survey", prompt: a.prompt, display: a.display, options: a.options, multiple: a.multiple, ...(a.private ? { private: true } : {}) } });
    });
  });
  return slides;
}
