// CLS-109 복습폼 — 한 장에 여러 문항(퀴즈 · 척도 · 서술)을 두고, 학생이 혼자 풀어 한 번에 제출한다.
// 강사 화면은 구글 폼 「응답 요약」처럼 문항별로 몇 명이 무엇을 골랐는지, 의견은 모아서 보여 준다.
// 응답은 설문 응답(surveyResponses)에 answers 로 함께 저장한다 — 백업 · 가명 · 기록 지우기 · 참여 점수가 그대로 따라온다.
import type { SurveyResponse } from "./survey.ts";

export type FormItem =
  /** 객관식. a 가 있으면 퀴즈(정답 번호), 없으면 설문 */
  | { kind: "choice"; q: string; o: string[]; a?: number; /** 학생용: 정답은 빼고 퀴즈라는 표시만 */ quiz?: true }
  /** 척도 1~max (구글 폼 「선형 배율」) */
  | { kind: "scale"; q: string; max: number; low: string; high: string }
  /** 서술. private 면 강사만 본다 */
  | { kind: "text"; q: string; private?: boolean };
export type FormContent = { id: string; type: "form"; prompt: string; items: FormItem[] };
export type FormAnswer = number | string | null;

const MAX_ITEMS = 20;
const str = (v: unknown, max: number, what: string) => {
  if (typeof v !== "string" || !v.trim() || v.trim().length > max) throw new Error(`${what}을(를) ${max}자 이내로 입력해 주세요.`);
  return v.trim();
};

export function cleanForm(content: FormContent): FormContent {
  const prompt = str(content?.prompt, 160, "복습폼 제목");
  if (!Array.isArray(content.items) || !content.items.length || content.items.length > MAX_ITEMS) throw new Error(`문항은 1~${MAX_ITEMS}개로 넣어 주세요.`);
  const items: FormItem[] = content.items.map((raw, i) => {
    const it = raw as Record<string, unknown>;
    const q = str(it?.q, 300, `${i + 1}번 문항`);
    if (it.kind === "choice") {
      const o = it.o;
      if (!Array.isArray(o) || o.length < 2 || o.length > 10 || o.some(x => typeof x !== "string" || !x.trim() || x.trim().length > 100)) throw new Error(`${i + 1}번 문항의 보기는 2~10개, 각각 100자 이내로 넣어 주세요.`);
      const opts = (o as string[]).map(x => x.trim());
      if (new Set(opts).size !== opts.length) throw new Error(`${i + 1}번 문항에 같은 보기가 있어요.`);
      if (it.a !== undefined && (!Number.isInteger(it.a) || (it.a as number) < 0 || (it.a as number) >= opts.length)) throw new Error(`${i + 1}번 문항의 정답 번호를 확인해 주세요.`);
      return it.a === undefined ? { kind: "choice", q, o: opts } : { kind: "choice", q, o: opts, a: it.a as number };
    }
    if (it.kind === "scale") {
      if (it.max !== 5 && it.max !== 10) throw new Error(`${i + 1}번 척도는 5점 또는 10점으로 정해 주세요.`);
      return { kind: "scale", q, max: it.max, low: str(it.low, 30, `${i + 1}번 척도의 낮은 쪽 이름`), high: str(it.high, 30, `${i + 1}번 척도의 높은 쪽 이름`) };
    }
    if (it.kind === "text") return it.private === true ? { kind: "text", q, private: true } : { kind: "text", q };
    throw new Error(`${i + 1}번 문항 종류를 확인해 주세요.`);
  });
  return { id: content.id, type: "form", prompt, items };
}

export const isQuiz = (it: FormItem): it is Extract<FormItem, { kind: "choice" }> & { a: number } => it.kind === "choice" && it.a !== undefined;
export const hasQuiz = (c: FormContent) => c.items.some(isQuiz);

/** 학생에게 내려보낼 때 정답 번호를 뺀다(공개 전) */
export function formForStudent(c: FormContent): FormContent {
  return { ...c, items: c.items.map(it => it.kind === "choice" ? { kind: "choice", q: it.q, o: it.o, ...(it.a !== undefined ? { quiz: true as const } : {}) } : it) };
}

export function cleanFormResponse(content: FormContent, response: SurveyResponse): SurveyResponse {
  if (typeof response.responderId !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(response.responderId)) throw new Error("응답을 확인해 주세요.");
  const raw = response.answers;
  if (!Array.isArray(raw) || raw.length !== content.items.length) throw new Error("문항 수가 맞지 않아요. 새로고침한 뒤 다시 내 주세요.");
  const answers: FormAnswer[] = content.items.map((it, i) => {
    const v = raw[i];
    if (v === null || v === undefined || v === "") return null;
    if (it.kind === "choice") { if (!Number.isInteger(v) || (v as number) < 0 || (v as number) >= it.o.length) throw new Error(`${i + 1}번 답을 확인해 주세요.`); return v as number; }
    if (it.kind === "scale") { if (!Number.isInteger(v) || (v as number) < 1 || (v as number) > it.max) throw new Error(`${i + 1}번 답을 확인해 주세요.`); return v as number; }
    if (typeof v !== "string") throw new Error(`${i + 1}번 답을 확인해 주세요.`);
    const text = v.normalize("NFKC").replace(/\r\n?/g, "\n").trim();
    if (text.length > 500 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) throw new Error(`${i + 1}번 답은 500자 이내로 적어 주세요.`);
    return text || null;
  });
  if (answers.every(a => a === null)) throw new Error("한 문항 이상 답해 주세요.");
  return { slideId: content.id, responderId: response.responderId, answers };
}

/** 퀴즈 점수(맞힌 수 / 퀴즈 수). 퀴즈가 없으면 null */
export function formScore(c: FormContent, answers: FormAnswer[] | undefined) {
  const quiz = c.items.map((it, i) => [it, i] as const).filter(([it]) => isQuiz(it));
  if (!quiz.length) return null;
  return { right: quiz.filter(([it, i]) => answers?.[i] === (it as { a: number }).a).length, total: quiz.length };
}

export type ItemSummary =
  | { kind: "choice"; answered: number; counts: number[]; right: number | null }
  | { kind: "scale"; answered: number; counts: number[]; average: number | null }
  | { kind: "text"; answered: number; texts: string[] };

/** 구글 폼 「응답 요약」 — 응답 수, 문항별 집계, 퀴즈 점수 분포 */
export function formSummary(c: FormContent, all: SurveyResponse[]) {
  const responses = all.filter(r => r.slideId === c.id && Array.isArray(r.answers));
  const items: ItemSummary[] = c.items.map((it, i) => {
    const vals = responses.map(r => r.answers![i]).filter(v => v !== null && v !== undefined);
    if (it.kind === "text") return { kind: "text", answered: vals.length, texts: vals.map(String) };
    const size = it.kind === "choice" ? it.o.length : it.max;
    const counts = Array.from({ length: size }, (_, k) => vals.filter(v => v === (it.kind === "choice" ? k : k + 1)).length);
    if (it.kind === "choice") return { kind: "choice", answered: vals.length, counts, right: it.a === undefined ? null : counts[it.a] };
    const nums = vals as number[];
    return { kind: "scale", answered: vals.length, counts, average: nums.length ? Math.round(nums.reduce((s, v) => s + v, 0) / nums.length * 10) / 10 : null };
  });
  const quizTotal = c.items.filter(isQuiz).length;
  const scores = quizTotal ? responses.map(r => formScore(c, r.answers)!.right) : [];
  return {
    count: responses.length, items, quizTotal,
    /** 점수별 인원 (0점 ~ 만점) */
    distribution: quizTotal ? Array.from({ length: quizTotal + 1 }, (_, s) => scores.filter(x => x === s).length) : [],
    average: scores.length ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length * 10) / 10 : null,
  };
}

/** 강사가 고르는 기본 문항 (시넥스 · 세일즈포스 복습 폼 마무리 문항) */
export const PRESET_ITEMS: { key: string; label: string; item: FormItem }[] = [
  { key: "level", label: "지난 수업 난이도 (1~10)", item: { kind: "scale", q: "지난 수업 난이도는 어땠나요?", max: 10, low: "너무 쉬웠어요", high: "너무 어려웠어요" } },
  { key: "speed", label: "지난 수업 속도 (1~10)", item: { kind: "scale", q: "지난 수업 속도는 어땠나요?", max: 10, low: "너무 느렸어요", high: "너무 빨라 따라가기 어려웠어요" } },
  { key: "hard", label: "어려웠던 부분 · 강사만 봄", item: { kind: "text", q: "지난 수업에서 어려웠던 부분이나 다시 듣고 싶은 부분을 적어 주세요.", private: true } },
  { key: "ask", label: "강사에게 건의할 점 · 강사만 봄", item: { kind: "text", q: "강사님께 건의하고 싶은 점이 있다면 적어 주세요.", private: true } },
  { key: "tmi", label: "오늘의 TMI · 아무말 대잔치", item: { kind: "text", q: "오늘의 TMI · 아무말 대잔치 (음악 추천도 좋아요)" } },
];

/**
 * 강사가 직접 적는 문항. 빈 줄로 문항을 나눈다.
 *   Q. 질문            ← 「Q.」 없이 첫 줄만 적어도 된다
 *   - 보기             ← 보기가 있으면 객관식, 없으면 서술
 *   - *정답 보기        ← 「*」를 붙이면 퀴즈 정답
 *   (강사만) 질문      ← 서술 문항을 강사만 보게
 */
export function parseFormText(text: string): FormItem[] {
  return text.replace(/\r\n?/g, "\n").split(/\n\s*\n/).map(b => b.split("\n").map(l => l.trim()).filter(Boolean)).filter(b => b.length).map((lines, i) => {
    let q = lines[0].replace(/^Q\s*[.:)]\s*/i, "");
    const opts = lines.slice(1).filter(l => /^[-•]/.test(l)).map(l => l.replace(/^[-•]\s*/, ""));
    if (!opts.length) {
      const priv = /^\(강사만\)\s*/.test(q);
      q = q.replace(/^\(강사만\)\s*/, "");
      return priv ? { kind: "text", q, private: true } : { kind: "text", q };
    }
    const answer = opts.findIndex(o => o.startsWith("*"));
    if (opts.filter(o => o.startsWith("*")).length > 1) throw new Error(`${i + 1}번 문항에 정답 표시(*)가 둘 이상이에요.`);
    const o = opts.map(x => x.replace(/^\*\s*/, ""));
    return answer >= 0 ? { kind: "choice", q, o, a: answer } : { kind: "choice", q, o };
  });
}
