// 수업 하나의 진행 상태(슬라이드·덱·응답)를 다루는 서버 쪽 로직.
//
// 저장은 lib/live/storage.ts의 공유 키-값 저장소에 맡긴다 (로컬=파일, 배포=Upstash Redis).
// 쓰기는 "읽어둔 값이 그대로일 때만" 이뤄지고, 실패하면 다시 읽어서 얹는다.
// 학생 스무 명이 같은 순간에 응답을 눌러도 서로의 표를 지우지 않게 하기 위한 것이다.

import { createHash, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { isLookKey } from "../characters/model";
import { initialSessionState } from "../sync/types";
import { parseDeckMarkdown } from "../lecture/parseDeck";
import { kv } from "./storage";
import { SEED_OWNER, guideFor, seedDemoStudents, seedPostsFor } from "./sample";
import type { DeckSlide } from "../types";
import type { Stroke } from "../lecture/inkStore";
import type { LiveState, LiveCommand } from "./types";
import { cleanSurvey, cleanSurveyResponse, hidePrivateSurveys } from "../lecture/survey";
import { cleanForm, cleanFormResponse, formForStudent } from "../lecture/reviewForm";
import { cleanJournalDraft } from "../lecture/studentStats";
import { liveRanking } from "../lecture/ranking";
import { REACTIONS } from "./reactions";
import { BACKUP_INTERVAL, saveBackup } from "./backups";
import { ringBell } from "./bell";
import { checkTimer } from "./timer";
import { checkAir } from "./air";
import { buildWebSlides, cleanWebParts, cleanWebDeck } from "../lecture/webDeck";
import { hideIds, maskJournalKey, reservedResponder, validResponder } from "./pseudonym";
import { SAMPLE_PDF, mergeMines, summarizeMine, type MineSummary } from "./mine";
import { MAX_PERIODS, SEP, cleanLabel, isPeriod, nextNumber, otherScores, ownPeriod, parentOf, storeIdOf, viewRevision, type PeriodMeta } from "./periods";

/** 학생도 보낼 수 있는 명령. 나머지는 수업을 연 강사만 */
const STUDENT_ACTIONS: ReadonlySet<LiveCommand["action"]> = new Set(["respond", "addPost", "removePost", "likePost", "react", "wordRespond", "surveyRespond", "identify"]);

/** 문항 하나에 답할 수 있는 사람, 결과물 하나에 달 수 있는 좋아요 */
const MAX_PER_ITEM = 500;
/** 학생 명령으로 커질 수 있는 수업 크기. 배포 응답 한도(4.5MB)를 넘기면 모두의 화면이 멈춘다 */
const MAX_STATE_BYTES = 3 * 1024 * 1024;
/** 교안·응답을 지우거나 바꾸는 강사 명령 — 직전 상태를 남겨 둔다 */
const DESTRUCTIVE: ReadonlySet<LiveCommand["action"]> = new Set(["sample", "replaceMaterial", "deck", "reset", "removeItem", "removePost", "guide"]);

interface Stored extends LiveState {
  teacherToken: string; backupAt?: number; backupRevision?: number;
  /** 섹션(CLS-137) — 원래 수업에만 있다 */
  periods?: PeriodMeta[]; currentPeriod?: string; switchNo?: number;
}
/** 부른 이름이 실제로 가리키는 자리. main은 섹션을 쓰는 수업일 때만 */
interface Place { store: string; doc: string; main: Stored | null; state: Stored }

const INK_TOOLS: ReadonlySet<string> = new Set(["pen", "highlighter", "line", "arrow", "rect", "ellipse"]);
const INK_MAX_POINTS = 2000;
const INK_MAX_STROKES = 300;

/** 판서 한 획을 검사하고 좌표를 줄여 담는다 (매 폴링마다 내려가므로 작게) */
function cleanStroke(stroke: Stroke): Stroke {
  if (!stroke || typeof stroke.id !== "string" || !/^[a-zA-Z0-9_-]{1,40}$/.test(stroke.id) ||
    !INK_TOOLS.has(stroke.tool) || typeof stroke.color !== "string" || !/^#[0-9a-fA-F]{3,8}$/.test(stroke.color) ||
    typeof stroke.width !== "number" || !(stroke.width > 0 && stroke.width < 0.1) ||
    !Array.isArray(stroke.points) || stroke.points.length < 2)
    throw new Error("판서를 확인해 주세요.");
  let points = stroke.points;
  // 아주 긴 획은 솎아낸다 — 끝점은 남긴다
  if (points.length > INK_MAX_POINTS) {
    const step = Math.ceil(points.length / INK_MAX_POINTS);
    points = [...points.filter((_, i) => i % step === 0), points[points.length - 1]];
  }
  const round = (n: unknown) => {
    if (typeof n !== "number" || !Number.isFinite(n)) throw new Error("판서를 확인해 주세요.");
    return Math.round(Math.min(1.5, Math.max(-0.5, n)) * 10000) / 10000;
  };
  return { id: stroke.id, tool: stroke.tool, color: stroke.color, width: stroke.width,
    points: points.map(p => [round(p?.[0]), round(p?.[1])] as [number, number]) };
}

/** 화면으로 내려가는 크기. 판서는 한 장씩만 내려가므로 뺀다 */
function stateBytes(state: Stored) { return Buffer.byteLength(JSON.stringify({ ...state, ink: undefined }), "utf8"); }

/** 명령을 보낸 사람의 식별자 */
function actorOf(command: LiveCommand): unknown {
  const c = command as { responderId?: unknown; ownerId?: unknown; senderId?: unknown };
  // 행동마다 실제로 쓰는 칸을 본다 — 다른 칸을 끼워 넣어 검사를 비켜 가지 못하게
  switch (command.action) {
    case "addPost": case "removePost": case "likePost": return c.ownerId;
    case "react": return c.senderId;
    default: return c.responderId;
  }
}

/** 지금 화면에 걸린 슬라이드의 PDF 쪽 번호 — 판서는 이 번호로 묶인다 */
function currentInkPage(state: Stored) {
  const slide = state.deck?.slides.find(s => s.slideNo === state.session.currentSlide);
  return slide?.pdfPage ?? state.session.currentSlide;
}

const RETRIES = 6;

/**
 * "샘플" 버튼이 여는 강의 — ICT 전주 바이브코딩 2회차.
 * 실습 6개에 갤러리가 있고 퀴즈가 9문항이라, 슬라이드·참여요소·게시판을 한 번에 보여줄 수 있다.
 *
 * `intro`는 교안에는 없고 PDF 앞에만 있는 장들이다. 다른 강의로 바꿀 때는
 * 교안 첫 슬라이드가 PDF 몇 쪽인지 확인해서 이 목록을 맞춰주면 된다.
 */
const SAMPLE = {
  deck: "data/samples/jeonju-day-02.md",
  pdf: SAMPLE_PDF,
  name: "ICT 전주 바이브코딩 2회차 (샘플)",
  intro: ["출석 확인, 접속 직후 할 일", "DAY 2 — Claude 데스크탑 앱으로 문서 작업하기"],
} as const;

export function validId(id: string) { return /^[a-zA-Z0-9_-]{1,64}$/.test(id); }
function key(id: string) { return `session:${id}`; }

function parse(raw: string | null): Stored | null {
  if (!raw) return null;
  try { return JSON.parse(raw) as Stored; } catch { return null; }
}

/**
 * 방금 읽어온 수업. 같은 순간에 들어온 폴링들이 저장소를 한 번만 열게 한다.
 *
 * 학생 서른 명이 0.7초마다 «바뀐 거 있어요?»를 묻는데, 그때마다 저장소를 열면
 * 세 시간 수업 한 번에 오십만 번을 읽는다 (Upstash 무료 한도가 대략 그만큼이다).
 * 거의 같은 시각의 질문들은 같은 답을 받아야 맞으므로, 짧게 들고 있다가 나눠준다.
 *
 * 수업이 바뀌는 쪽(execute)은 이 기억을 쓰지 않는다 — 쓰기는 항상 최신 값 위에 얹어야 한다.
 */
const CACHE_MS = 500;
const cachedReads = new Map<string, { at: number; raw: string | null; parsed?: Stored | null }>();

async function readRaw(id: string, maxAge = CACHE_MS): Promise<string | null> {
  const hit = cachedReads.get(id);
  const now = Date.now();
  if (hit && now - hit.at < maxAge) return hit.raw;

  const raw = await kv().get(key(id));
  // 내용이 같으면 풀어 둔 것도 그대로 쓴다(OPS-07)
  cachedReads.set(id, { at: now, raw, parsed: hit && hit.raw === raw ? hit.parsed : undefined });
  // 오래된 것은 흘려보낸다 — 세션이 쌓여도 메모리가 늘지 않게
  if (cachedReads.size > 200) {
    for (const [k, v] of cachedReads) if (now - v.at > CACHE_MS) cachedReads.delete(k);
  }
  return raw;
}

/**
 * 읽기 전용으로 풀어 둔 수업(OPS-07). 2026-12-10 Vercel 무료 한도(Fluid Active CPU)를 넘어 운영이 멈췄고,
 * CPU의 절반 이상이 수업 폴링(/api/live/[id])이었다 — 묻는 사람마다 큰 수업 JSON을 다시 풀고 있었다.
 * 같은 글자면 한 번 푼 것을 나눠 쓴다. 돌려받은 쪽은 고치지 않는다(쓰기는 execute가 저장소에서 새로 읽는다).
 */
async function readParsed(id: string, maxAge = CACHE_MS): Promise<Stored | null> {
  const raw = await readRaw(id, maxAge);
  const hit = cachedReads.get(id);
  if (!hit || hit.raw !== raw) return parse(raw);
  if (hit.parsed === undefined) hit.parsed = parse(raw);
  return hit.parsed;
}

/** 수업이 바뀌었으니 기억해 둔 답을 버린다 */
function forget(id: string) {
  cachedReads.delete(id);
}

/** 수업 코드 → 지금 섹션, 섹션 이름 → 그 섹션(CLS-137). 섹션을 쓰지 않는 수업은 자기 자신 */
async function locate(id: string, read: (store: string) => Promise<Stored | null>): Promise<Place | null> {
  const mainId = parentOf(id);
  const main = await read(mainId);
  if (!main) return null;
  if (!main.periods?.length) return id === mainId ? { store: id, doc: id, main: null, state: main } : null;
  const own: Place = { store: mainId, doc: ownPeriod(mainId), main, state: main };
  const doc = id === mainId ? main.currentPeriod ?? own.doc : id;
  if (!main.periods.some(p => p.id === doc)) return null;
  if (doc === own.doc) return own;
  const state = await read(doc);
  if (state) return { store: doc, doc, main, state };
  return id === mainId ? own : null; // 섹션 기록이 사라졌으면 섹션 1을 보여 준다
}
const placeOf = (id: string, maxAge = CACHE_MS) => locate(id, store => readParsed(store, maxAge));
const freshPlace = (id: string) => locate(id, async store => parse(await kv().get(key(store))));
const revisionOf = (place: Pick<Place, "main" | "state">) => (place.main ? viewRevision(place.main.switchNo, place.state.revision) : place.state.revision);
/** 학생이 콕 집어 열 수 있는 섹션인가 — 강사가 한 번이라도 연 섹션만 */
const openedFor = (place: Place) => !place.main || place.main.periods!.some(p => p.id === place.doc && p.openedAt !== null);

/** 다른 API·페이지가 읽는 수업. 참여자 식별자는 강사용 가명으로 바뀌어 있다 (원본은 이 파일 밖으로 나가지 않는다) */
export async function readSession(id: string, fresh = false): Promise<Stored | null> {
  if (!validId(id)) return null;
  const state = (await (fresh ? freshPlace(id) : placeOf(id)))?.state;
  return !state ? null : { ...state, ...hideIds(state, state.teacherToken, true) };
}

/** 학생 「내 강의실」(CLS-43) — 내 탭 식별자로 남긴 응답·진행·결과물만 추린다. 다른 학생 것은 나가지 않는다 */
export async function readMine(id: string, ids: string[]): Promise<MineSummary | null> {
  if (!validId(id) || ids.length === 0) return null;
  const views = await readPeriods(id);
  return views && mergeMines(views.map(v => ({ label: v.label, mine: summarizeMine(v.state, ids) })));
}

/** 학생에게 연 섹션 전부(순서대로). 섹션을 쓰지 않으면 수업 하나 — label이 비어 있다. code는 복습 화면 주소에 쓴다 */
export async function readPeriods(id: string): Promise<{ code: string; label: string; state: Stored }[] | null> {
  if (!validId(id)) return null;
  const place = await placeOf(id);
  if (!place) return null;
  if (!place.main || isPeriod(id)) return [{ code: id, label: "", state: place.state }];
  const opened = place.main.periods!.filter(p => p.openedAt !== null);
  const read = await Promise.all(opened.map(async p => ({ code: p.id, label: p.label, state: (await placeOf(p.id))?.state ?? null })));
  return read.filter((v): v is { code: string; label: string; state: Stored } => v.state !== null);
}

/** 이 열쇠를 가진 사람이 수업을 연 강사인가 */
/** 진행권 가져오기(CLS-76)용: 저장된 강사 열쇠. 권한 확인은 부른 쪽(claim 라우트)이 먼저 한다 */
export async function teacherTokenOf(id: string): Promise<string | null> {
  if (!validId(id)) return null;
  const state = parse(await kv().get(key(storeIdOf(id))));
  return state && typeof state.teacherToken === "string" && state.teacherToken ? state.teacherToken : null;
}

export async function isTeacherOf(id: string, token: string): Promise<boolean> {
  if (!validId(id) || !token) return false;
  const state = (await placeOf(id, 20_000))?.state;
  return !!state && isTeacher(state, token);
}

/**
 * 화면이 폴링하는 수업. viewerId(본인 식별자)만 그대로, 나머지는 가명.
 * want: 알림으로 들은 번호. 기억해 둔 답이 그보다 옛것이면 저장소를 다시 연다(0.1초에 한 번까지만).
 */
export async function readPublicState(id: string, token: string, viewerId: string, want = 0, have?: number): Promise<LiveState | number | null> {
  if (!validId(id)) return null;
  let place = await placeOf(id);
  if (place && revisionOf(place) < want) place = await placeOf(id, 100);
  if (!place) return null;
  const teacher = isTeacher(place.state, token);
  if (!teacher && !openedFor(place)) return null;
  const revision = revisionOf(place);
  // 이미 가진 것과 같으면 화면용으로 다시 만들지 않고 번호만 돌려준다(204) — OPS-07
  if (have === revision) return revision;
  return publicState(place.state, teacher, viewerId, place);
}

export function isTeacher(state: Stored, token: string) {
  if (!token || typeof state.teacherToken !== "string" || !state.teacherToken) return false;
  // 길이가 달라도 같은 시간에 비교하도록 해시끼리 맞춰 본다
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(state.teacherToken), digest(token));
}

/** 섹션 목록과 지금 보는 섹션. 학생에게는 연 섹션만, 점수표는 내려가지 않는다 */
function periodView(place: Pick<Place, "main" | "doc"> | undefined, teacher: boolean) {
  const main = place?.main;
  if (!place || !main?.periods) return {};
  const own = main.periods[0]?.id;
  return {
    periodId: place.doc,
    periods: main.periods.filter(p => teacher || p.openedAt !== null).map(p => ({
      id: p.id, label: p.label, opened: p.openedAt !== null, current: p.id === (main.currentPeriod ?? own),
      // 섹션 1은 이 기록 안에 있으니 늘 최신 값
      name: p.id === own ? main.session.pdfName : p.name, slides: p.id === own ? main.session.totalSlides : p.slides,
    })),
  };
}

export function publicState(state: Stored, teacher: boolean, viewerId = "", place?: Pick<Place, "main" | "doc">): LiveState {
  // CLS-108 강사만 보는 서술형 카드(건의 · 어려웠던 점) — 학생에게는 본인 답만 내려준다(화면 숨김이 아니라 여기서 뺀다)
  // CLS-109 복습폼도 학생에게는 본인 답만(의견 · 점수가 남에게 보이지 않게)
  const privateIds = new Set((state.deck?.slides ?? []).flatMap(s => (s.content?.type === "survey" && s.content.private) || s.content?.type === "form" ? [s.content.id] : []));
  const safe = hideIds(teacher ? state : hidePrivateSurveys(state, privateIds, viewerId), state.teacherToken, teacher, viewerId);
  // 샘플 강의로 열린 수업이면 실습 안내문을 파일에서 붙여 준다.
  // 저장된 덱에 넣어두지 않기 때문에, 안내문을 고치면 이미 열려 있는 수업에도 바로 반영된다.
  const sample = state.session.pdfKey === SAMPLE.pdf;
  // CLS-91: 복습 풀이 — 내가 답한 문항은 강사님이 이미 지나간 장이면 정답을 내려 준다(«정답 확인»).
  // 아직 수업에서 오지 않은 장은 주지 않는다 — 수업 중에 복습 화면으로 미리 정답을 알아내지 못하게
  const answered = new Set(viewerId && !teacher ? state.responses.filter(r => r.responderId === viewerId).map(r => r.itemId) : []);

  return {
    session: { ...state.session, ...periodView(place, teacher) }, revision: revisionOf({ main: place?.main ?? null, state }), responses: safe.responses,
    posts: safe.posts,
    surveyResponses: safe.surveyResponses,
    wordResponses: safe.wordResponses,
    reactions: (safe.reactions ?? []).filter(r => Date.now() - r.createdAt < 5000),
    // 판서는 쌓이면 커진다 — 모두가 보고 있는 한 장 것만 내려준다
    ink: (() => { const page = currentInkPage(state); const strokes = state.ink?.[page]; return strokes?.length ? { [page]: strokes } : {}; })(),
    // 학생 이름과 AI 일지는 강사 화면에서만 본다
    ...(teacher ? { roster: safe.roster ?? {}, studentReport: safe.studentReport ?? null } : {}),
    // 랭킹엔 이름과 점수만 담긴다 — 탭 식별자는 내려가지 않는다
    ...(state.session.ranking === false ? {} : { ranking: liveRanking(state, viewerId, teacher ? 10 : 5, otherScores(place?.main?.periods, place?.doc ?? "")) }),
    deck: state.deck && { ...state.deck, slides: state.deck.slides.map(slide => ({
      guide: sample && slide.kind === "lab" && slide.labNo !== null ? guideFor(slide.labNo) : slide.guide ?? null,
      // 파서를 고치기 전에 저장된 수업에는 퀴즈가 아닌 슬라이드에도 문항이 남아 있다.
      ...slide,
      // CLS-109 복습폼 퀴즈 정답은 강사가 그 장에서 정답 공개를 누르기 전까지 학생에게 보내지 않는다
      ...(slide.content?.type === "form" && !teacher && !(state.session.revealAnswer && slide.slideNo === state.session.currentSlide) ? { content: formForStudent(slide.content) } : {}),
      items: slide.items.filter(item => slide.kind === "quiz" || item.progress).map(item => ({ ...item,
        hasAnswer: item.answers.length > 0,
        multiple: item.answers.length > 1,
        answers: teacher || (state.session.revealAnswer && slide.slideNo === state.session.currentSlide)
          || (answered.has(item.id) && slide.slideNo < state.session.currentSlide)
          ? item.answers : [],
      })),
    })) },
  };
}

/**
 * 그 슬라이드의 구성을 꺼낸다. 없으면 만들어 둔다.
 *
 * PDF만 올린 수업은 덱이 아예 없거나(제목을 못 뽑은 경우) 슬라이드 수가 모자랄 수 있다.
 * 강사가 "퀴즈 넣기"를 누른 자리에서 바로 만들어 줘야 교안 없이도 쓸 수 있다.
 */
function ensureSlide(state: Stored, id: string, slideNo: number): DeckSlide {
  if (!Number.isInteger(slideNo) || slideNo < 1) throw new Error("슬라이드 번호를 확인해 주세요.");

  const blank = (no: number): DeckSlide => ({
    slideNo: no, title: `슬라이드 ${no}`, kind: "normal", labNo: null, boardId: null, items: [],
  });

  if (!state.deck) {
    const total = Math.max(state.session.totalSlides, slideNo);
    state.deck = {
      sessionId: id, classId: null, source: "pdf", updatedAt: Date.now(),
      slides: Array.from({ length: total }, (_, i) => blank(i + 1)),
    };
  }

  let slide = state.deck.slides.find(s => s.slideNo === slideNo);
  if (!slide) {
    slide = blank(slideNo);
    state.deck.slides.push(slide);
    state.deck.slides.sort((a, b) => a.slideNo - b.slideNo);
  }
  return slide;
}

/** 명령 하나를 상태에 적용한다. 저장은 호출한 쪽이 한다. */
function apply(id: string, state: Stored, command: LiveCommand, teacher: boolean) {
    switch (command.action) {
    case "backup": break;
    case "importQuiz": {
      const slide=state.deck?.slides.find(s=>s.slideNo===command.slideNo);
      if(state.session.pdfKey!==command.pdfKey||!slide||slide.content||(slide.pdfPage??slide.slideNo)!==command.pdfPage)
        throw new Error("자료 구성이 바뀌었어요. 다시 불러와 주세요.");
      if(slide.items.length) break; // retries and simultaneous imports never overwrite existing questions
      if(!Array.isArray(command.items)||!command.items.length||command.items.length>10) throw new Error("퀴즈 문항을 확인해 주세요.");
      for(const item of command.items) {
        if(typeof item.question!=="string"||!item.question.trim()||item.question.length>2000||!Array.isArray(item.options)||item.options.length<2||item.options.length>9||item.options.some(o=>typeof o!=="string"||!o.trim()||o.length>1000)||!Array.isArray(item.answers)||!item.answers.length||item.answers.some(a=>!Number.isInteger(a)||a<0||a>=item.options.length)) throw new Error("퀴즈 문항과 정답을 확인해 주세요.");
      }
      slide.items=command.items.map((item,i)=>({...item,id:`ppt${command.slideNo}_${i+1}`,slideNo:command.slideNo,no:i+1}));
      slide.kind="quiz";
      break;
    }
    case "replaceMaterial": {
      if (!command.deck || !Array.isArray(command.deck.slides) || !command.deck.slides.length || command.deck.slides.length > 1000 ||
        typeof command.pdfKey !== "string" || !(/^(https:\/\/|\/api\/local-material\/)/.test(command.pdfKey))) throw new Error("교안 정보를 확인해 주세요.");
      state.deck = { ...command.deck, sessionId: id, updatedAt: Date.now() };
      state.responses = []; state.posts = []; state.reactions = []; state.wordResponses = []; state.surveyResponses = [];
      state.ink = {}; state.studentReport = null;
      // 섹션을 쓰는 수업은 이름을 남긴다 — 다른 섹션에 참여한 학생이 이름을 다시 적지 않게
      if (!isPeriod(id) && !state.periods?.length) state.roster = {};
      state.session = { ...initialSessionState, pdfKey: command.pdfKey, pdfName: command.name.slice(0, 200), totalSlides: command.deck.slides.length, currentSlide: 1 };
      break;
    }
    case "insertSlide": {
      if (!state.deck || !state.session.pdfKey) throw new Error("자료를 먼저 불러와 주세요.");
      if (state.deck.updatedAt !== command.expectedDeckUpdatedAt) throw new Error("수업 구성이 바뀌었어요. 추가 버튼을 다시 눌러 주세요.");
      const { content, anchor, side } = command;
      if (!Number.isInteger(anchor) || anchor < 1 || anchor > state.deck.slides.length || !["before", "after"].includes(side))
        throw new Error("추가할 위치를 확인해 주세요.");
      if (!content || !/^[a-zA-Z0-9_-]{8,100}$/.test(content.id) || state.deck.slides.some(s => s.content?.id === content.id))
        throw new Error("페이지 정보를 확인해 주세요.");
      if (content.type !== "image" && content.type !== "wordcloud" && content.type !== "survey" && content.type !== "form") throw new Error("지원하지 않는 페이지입니다.");
      if (content.type === "image" && (typeof content.imageUrl !== "string" || !/^\/api\/image\/[a-z0-9]{8,64}$/.test(content.imageUrl)))
        throw new Error("이미지를 먼저 첨부해 주세요.");
      if (content.type === "wordcloud" && (typeof content.prompt !== "string" || !content.prompt.trim() || content.prompt.length > 160))
        throw new Error("질문을 160자 이내로 입력해 주세요.");
      if (typeof command.title !== "string" || !command.title.trim() || command.title.length > 160) throw new Error("제목을 확인해 주세요.");
      if (state.deck.slides.length >= 1000) throw new Error("수업에는 1,000장까지 넣을 수 있어요.");
      const at = anchor + (side === "after" ? 1 : 0);
      // 원본 페이지와 문항 ID는 유지하고 표시 순서와 위치 참조만 옮긴다.
      const slides = state.deck.slides.map(s => ({ ...s, ...(!s.content ? { pdfPage: s.pdfPage ?? s.slideNo } : {}) }));
      const cleanContent = content.type === "image"
        ? { id: content.id, type: "image" as const, imageUrl: content.imageUrl }
        : content.type === "survey" ? cleanSurvey(content) : content.type === "form" ? cleanForm(content) : { id: content.id, type: "wordcloud" as const, prompt: content.prompt.trim() };
      slides.splice(at - 1, 0, { slideNo: at, title: command.title.trim(), kind: "normal", labNo: null, boardId: null, items: [], content: cleanContent });
      state.deck.slides = slides.map((s, i) => ({ ...s, slideNo: i + 1, items: s.items.map(q => ({ ...q, slideNo: i + 1 })) }));
      state.posts = state.posts.map(p => ({ ...p, slideNo: p.slideNo >= at ? p.slideNo + 1 : p.slideNo }));
      state.reactions = [];
      state.deck.updatedAt = Math.max(Date.now(), state.deck.updatedAt + 1);
      state.session.totalSlides = slides.length;
      state.session.currentSlide = at;
      state.session.revealAnswer = false;
      state.session.activeActivityId = null;
      break;
    }
    case "surveyRespond": {
      const content = state.deck?.slides.find(s => s.slideNo === state.session.currentSlide)?.content;
      if ((content?.type !== "survey" && content?.type !== "form") || content.id !== command.slideId) throw new Error("현재 질문에만 참여할 수 있어요.");
      if (content.type === "form" && state.session.revealAnswer) throw new Error("정답이 공개되어 제출이 닫혔어요.");
      const response = content.type === "form" ? cleanFormResponse(content, command) : cleanSurveyResponse(content, command);
      const others = (state.surveyResponses ?? []).filter(r => !(r.slideId === content.id && r.responderId === command.responderId));
      if (others.filter(r => r.slideId === content.id).length >= 200) throw new Error("이 페이지에는 200명까지 참여할 수 있어요.");
      state.surveyResponses = [...others, response];
      break;
    }
    case "wordRespond": {
      const content = state.deck?.slides.find(s => s.slideNo === state.session.currentSlide)?.content;
      if (content?.type !== "wordcloud" || content.id !== command.slideId) throw new Error("현재 워드클라우드에만 참여할 수 있어요.");
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(command.responderId) || typeof command.word !== "string") throw new Error("응답을 확인해 주세요.");
      const word = command.word.normalize("NFKC").trim().replace(/\s+/g, " ");
      if (!word || Array.from(word).length > 20 || /[\u0000-\u001f\u007f]/.test(word)) throw new Error("단어 또는 짧은 표현을 20자 이내로 입력해 주세요.");
      const others = (state.wordResponses ?? []).filter(r => !(r.slideId === content.id && r.responderId === command.responderId));
      if (others.filter(r => r.slideId === content.id).length >= 200) throw new Error("이 페이지에는 200명까지 참여할 수 있어요.");
      state.wordResponses = [...others, { slideId: content.id, responderId: command.responderId, word }];
      break;
    }
    case "react": {
      if (!state.session.pdfKey || command.slideNo !== state.session.currentSlide)
        throw new Error("현재 슬라이드에서만 반응할 수 있어요.");
      if (!REACTIONS.some(r => r.emoji === command.emoji) || !/^[a-zA-Z0-9_-]{1,100}$/.test(command.senderId))
        throw new Error("반응을 확인해 주세요.");
      const now = Date.now();
      const recent = (state.reactions ?? []).filter(r => now - r.createdAt < 5000);
      state.reactions = [...recent.slice(-79), { id: crypto.randomUUID(), slideNo: command.slideNo,
        emoji: command.emoji, senderId: command.senderId, createdAt: now }];
      break;
    }
    case "sample": {
      const parsed = parseDeckMarkdown(readFileSync(path.join(process.cwd(), SAMPLE.deck), "utf8"));
      // 교안은 본문 첫 장이 1번인데, PDF에는 출석 확인·표지 두 장이 앞에 더 있다.
      // 슬라이드 번호가 곧 PDF 페이지 번호이므로 교안 쪽을 밀어서 맞춘다.
      const shifted = parsed.map((s) => ({
        ...s,
        slideNo: s.slideNo + SAMPLE.intro.length,
        items: s.items.map((i) => ({ ...i, slideNo: i.slideNo + SAMPLE.intro.length })),
      }));
      const intro: DeckSlide[] = SAMPLE.intro.map((title, i) => ({
        slideNo: i + 1, title, kind: "normal", labNo: null, boardId: null, items: [],
      }));
      // 실습 안내문은 여기서 넣지 않는다 — publicState가 읽을 때 파일에서 붙인다.
      // 게시판에는 강사 예시를 하나씩 올려둔다.
      const slides = [...intro, ...shifted];
      state.deck = { sessionId: id, classId: null, slides, source: "md", updatedAt: Date.now() };
      state.responses = [];
      state.reactions = [];
      state.wordResponses = []; state.surveyResponses = [];
      state.ink = {}; state.studentReport = null;
      // 강사 예시 결과물 + 예시 학생 참여 기록 — 리포트와 AI 버튼을 바로 체험할 수 있게
      const demo = seedDemoStudents(slides);
      state.posts = [...seedPostsFor(slides.filter((s) => s.kind === "lab")), ...demo.posts];
      state.responses = demo.responses;
      state.roster = demo.roster;
      state.session = { ...initialSessionState, pdfKey: SAMPLE.pdf, pdfName: SAMPLE.name,
        totalSlides: SAMPLE.intro.length + parsed.length, currentSlide: 1 };
      break;
    }
    case "webDeck": {
      // 웹교안만으로 연 수업이면 자료 키가 웹교안 주소다 — 해제하면 빈 수업으로 돌아간다
      const webOnly = !state.session.pdfKey || state.session.pdfKey.startsWith("/lectures/");
      if (command.deck === null) {
        if (webOnly && state.session.pdfKey) { state.deck = null; state.session = { ...initialSessionState, title: state.session.title ?? null }; }
        else state.session = { ...state.session, webDeck: null, webStep: 0 };
        break;
      }
      const web = cleanWebDeck(command.deck);
      // 같은 교안을 다시 읽은 것이면(교안 파일을 고친 뒤) 응답·필기·현재 장은 그대로 둔다
      const same = state.session.webDeck?.url === web.url;
      if (webOnly) {
        const titles = Array.isArray(command.titles) ? command.titles : [];
        // 웹교안 장 사이에 교안이 적어 둔 워드클라우드·설문 장을 끼우고, 퀴즈·실습 장을 표시한다
        const slides = buildWebSlides(web.steps, titles, cleanWebParts(command.parts, web.steps.length));
        if (slides.length > 1000) throw new Error("수업에는 1,000장까지 넣을 수 있어요.");
        state.deck = { sessionId: id, classId: state.deck?.classId ?? null, source: "md", updatedAt: Date.now(), slides };
        if (same) {
          const currentSlide = Math.min(state.session.currentSlide || 1, slides.length);
          const page = slides[currentSlide - 1]?.pdfPage;
          const webStep = page ? Math.min(state.session.webStep ?? 0, web.steps[page - 1] ?? 0) : 0;
          // 다시 읽어서 사라진 문항·참여 장의 응답은 버린다
          const itemIds = new Set(slides.flatMap((x) => x.items.map((q) => q.id)));
          const contentIds = new Set(slides.flatMap((x) => (x.content ? [x.content.id] : [])));
          state.responses = state.responses.filter((r) => itemIds.has(r.itemId));
          state.wordResponses = (state.wordResponses ?? []).filter((r) => contentIds.has(r.slideId));
          state.surveyResponses = (state.surveyResponses ?? []).filter((r) => contentIds.has(r.slideId));
          state.session = { ...state.session, pdfName: web.title, totalSlides: slides.length, currentSlide, webDeck: web, webStep };
          break;
        }
        state.responses = []; state.posts = []; state.reactions = []; state.wordResponses = []; state.surveyResponses = [];
        state.ink = {}; state.studentReport = null;
        state.session = { ...initialSessionState, title: state.session.title ?? null, pdfKey: web.url, pdfName: web.title,
          totalSlides: slides.length, currentSlide: 1, webDeck: web, webStep: 0 };
      } else state.session = { ...state.session, webDeck: web, webStep: same ? state.session.webStep ?? 0 : 0 };
      break;
    }
    case "patch": {
      const raw = command.partial;
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("바꿀 내용을 확인해 주세요.");
      // 아는 칸만 꺼낸다 — 모르는 칸은 저장하지 않는다
      const p: Partial<typeof state.session> = {};
      if (raw.currentSlide !== undefined) p.currentSlide = raw.currentSlide;
      if (raw.totalSlides !== undefined) p.totalSlides = raw.totalSlides;
      if (raw.title !== undefined) p.title = raw.title;
      if (raw.revealAnswer !== undefined) {
        if (typeof raw.revealAnswer !== "boolean") throw new Error("정답 공개 값을 확인해 주세요.");
        p.revealAnswer = raw.revealAnswer;
      }
      if (raw.ranking !== undefined) {
        if (typeof raw.ranking !== "boolean") throw new Error("랭킹 표시 값을 확인해 주세요.");
        p.ranking = raw.ranking;
      }
      if (raw.unlisted !== undefined) {
        if (typeof raw.unlisted !== "boolean") throw new Error("공개 강의 값을 확인해 주세요.");
        p.unlisted = raw.unlisted;
      }
      if (raw.timer !== undefined) p.timer = raw.timer === null ? null : checkTimer(raw.timer);
      if (raw.air !== undefined) p.air = checkAir(raw.air);
      if (raw.webStep !== undefined) {
        if (!Number.isInteger(raw.webStep) || raw.webStep < 0 || raw.webStep > 30) throw new Error("교안 단계를 확인해 주세요.");
        p.webStep = raw.webStep;
      }
      for (const [field, max] of [["pdfKey", 2000], ["pdfName", 300], ["activeActivityId", 200]] as const) {
        const value = raw[field];
        if (value === undefined) continue;
        if (value !== null && (typeof value !== "string" || value.length > max)) throw new Error("수업 정보를 확인해 주세요.");
        p[field] = value;
      }
      if (p.currentSlide !== undefined && (!Number.isInteger(p.currentSlide) || p.currentSlide < 1 ||
        (state.session.totalSlides > 0 && p.currentSlide > state.session.totalSlides))) throw new Error("슬라이드 번호를 확인해 주세요.");
      if (p.totalSlides !== undefined && (!Number.isInteger(p.totalSlides) || p.totalSlides < 0)) throw new Error("슬라이드 수를 확인해 주세요.");
      if (p.title !== undefined && p.title !== null) {
        if (typeof p.title !== "string" || p.title.trim().length > 60) throw new Error("수업 제목은 60자까지 적을 수 있어요.");
        p.title = p.title.replace(/\s+/g, " ").trim() || null;
      }
      state.session = { ...state.session, ...p };
      if (p.currentSlide !== undefined) state.session.revealAnswer = false;
      // 장을 넘기면 「클릭하면 하나씩」은 처음부터
      if (p.currentSlide !== undefined && p.webStep === undefined) state.session.webStep = 0;
      break;
    }
    case "deck":
      state.deck = command.deck;
      state.responses = [];
      state.surveyResponses = (state.surveyResponses ?? []).filter(r => command.deck?.slides.some(s => s.content?.id === r.slideId));
      state.wordResponses = (state.wordResponses ?? []).filter(r => command.deck?.slides.some(s => s.content?.id === r.slideId));
      break;
    case "class": if (state.deck) state.deck.classId = command.classId; break;
    case "board": {
      const slide = state.deck?.slides.find(s => s.slideNo === command.slideNo);
      if (slide) slide.boardId = command.boardId;
      break;
    }
    case "respond": {
      // CLS-91 · 2026-12-18 사용자 「미션이나 갤러리 제출이 수업 끝나고도 가능해야할거같은데」 — 복습 화면에서는
      // 강사님이 띄운 장이 아니어도 답할 수 있다. 복습 답은 표시를 붙여 랭킹·발자국에서 뺀다
      const review = command.review === true;
      const item = review
        ? state.deck?.slides.flatMap(s => s.items).find(q => q.id === command.itemId)
        : state.deck?.slides.find(s => s.slideNo === state.session.currentSlide)?.items.find(q => q.id === command.itemId);
      if (!item || (!review && state.session.revealAnswer && item.answers.length > 0)) throw new Error("지금 답할 수 있는 문항이 아닙니다.");
      // 수업 중에 낸 답은 복습에서 덮어쓰지 않는다(실시간 기록이 복습 답으로 바뀌면 랭킹에서 빠진다)
      if (review && state.responses.some(r => r.itemId === item.id && r.responderId === command.responderId && !r.review))
        throw new Error("수업 중에 낸 답이 있어 복습에서는 바꿀 수 없어요.");
      const choices = command.choiceIndices ?? [command.choiceIndex];
      if (!Array.isArray(choices) || choices.some(i => !Number.isInteger(i) || i < 0 || i >= item.options.length) ||
        new Set(choices).size !== choices.length || (item.answers.length <= 1 && choices.length > 1) ||
        !/^[a-zA-Z0-9_-]{1,100}$/.test(command.responderId)) throw new Error("응답을 확인해 주세요.");
      state.responses = state.responses.filter(r => !(r.itemId === item.id && r.responderId === command.responderId));
      if (choices.length && state.responses.filter(r => r.itemId === item.id).length >= MAX_PER_ITEM)
        throw new Error(`이 문항에는 ${MAX_PER_ITEM}명까지 답할 수 있어요.`);
      if (choices.length) state.responses.push({ itemId: item.id, responderId: command.responderId, choiceIndex: choices[0], choiceIndices: choices, ...(review ? { review: true } : {}), createdAt: Date.now() });
      break;
    }
    case "reset": state.responses = state.responses.filter(r => r.itemId !== command.itemId); break;

    // ── 판서 ────────────────────────────────────────────────────────
    case "ink": {
      if (!Number.isInteger(command.slideNo) || command.slideNo < 1) throw new Error("슬라이드 번호를 확인해 주세요.");
      const stroke = cleanStroke(command.stroke);
      const ink = state.ink ?? {};
      const list = ink[command.slideNo] ?? [];
      // 같은 획을 다시 보내도(재시도) 한 번만 남긴다
      if (list.some(s => s.id === stroke.id)) break;
      if (list.length >= INK_MAX_STROKES) throw new Error("이 슬라이드에는 판서를 더 넣을 수 없어요. 지우고 다시 그려 주세요.");
      state.ink = { ...ink, [command.slideNo]: [...list, stroke] };
      break;
    }
    case "inkUndo": {
      const list = state.ink?.[command.slideNo];
      if (list?.length) state.ink = { ...state.ink, [command.slideNo]: list.slice(0, -1) };
      break;
    }
    case "inkClear": {
      if (command.slideNo === null) { state.ink = {}; break; }
      if (state.ink?.[command.slideNo]) { const next = { ...state.ink }; delete next[command.slideNo]; state.ink = next; }
      break;
    }

    // ── 교안 없이 강사가 직접 넣는 것들 ──────────────────────────────
    case "addItem": {
      const slide = ensureSlide(state, id, command.slideNo);
      const question = command.question.trim().slice(0, 300);
      const options = command.options.map(o => o.trim().slice(0, 200)).filter(Boolean);
      if (!question) throw new Error("질문을 입력해 주세요.");
      if (options.length < 2) throw new Error("선택지를 두 개 이상 입력해 주세요.");
      if (options.length > 9) throw new Error("선택지는 아홉 개까지 넣을 수 있어요.");
      if (slide.items.length >= 10) throw new Error("한 슬라이드에는 문항을 열 개까지 넣을 수 있어요.");
      const answers = [...new Set(command.answers)]
        .filter(i => Number.isInteger(i) && i >= 0 && i < options.length)
        .sort((a, b) => a - b);
      const no = slide.items.length + 1;
      slide.items.push({
        id: `m${command.slideNo}_${no}_${Date.now().toString(36)}`,
        slideNo: command.slideNo, no, question, options, answers,
      });
      // 실습 슬라이드에 문항을 얹는 경우도 있으니 실습 표시는 건드리지 않는다
      if (slide.kind === "normal") slide.kind = "quiz";
      break;
    }
    case "removeItem": {
      const slide = state.deck?.slides.find(s => s.slideNo === command.slideNo);
      if (!slide) break;
      slide.items = slide.items.filter(i => i.id !== command.itemId);
      state.responses = state.responses.filter(r => r.itemId !== command.itemId);
      if (slide.kind === "quiz" && slide.items.length === 0) slide.kind = "normal";
      break;
    }
    case "editItem": {
      const slide = state.deck?.slides.find(s => s.slideNo === command.slideNo);
      const item = slide?.items.find(i => i.id === command.itemId);
      if (!item) throw new Error("문항을 찾지 못했어요. 새로고침 후 다시 시도해 주세요.");
      if (typeof command.question !== "string" || !Array.isArray(command.options) || !Array.isArray(command.answers)) throw new Error("문항을 확인해 주세요.");
      const question = command.question.trim().slice(0, 2000);
      const options = command.options.map(o => (typeof o === "string" ? o.trim().slice(0, 1000) : "")).filter(Boolean);
      if (!question) throw new Error("질문을 입력해 주세요.");
      if (options.length < 2) throw new Error("선택지를 두 개 이상 입력해 주세요.");
      if (options.length > 9) throw new Error("선택지는 아홉 개까지 넣을 수 있어요.");
      const answers = [...new Set(command.answers)].filter(i => Number.isInteger(i) && i >= 0 && i < options.length).sort((a, b) => a - b);
      // 선택지가 바뀌면 이미 받은 응답의 번호가 다른 뜻이 된다 — 그 문항 응답은 비운다
      const optionsChanged = options.length !== item.options.length || options.some((o, i) => o !== item.options[i]);
      if (optionsChanged) state.responses = state.responses.filter(r => r.itemId !== item.id);
      Object.assign(item, { question, options, answers });
      break;
    }
    case "markLab": {
      const slide = ensureSlide(state, id, command.slideNo);
      if (command.labNo === null) {
        slide.kind = slide.items.length > 0 ? "quiz" : "normal";
        slide.labNo = null;
        slide.boardId = null;
        break;
      }
      if (!Number.isInteger(command.labNo) || command.labNo < 0 || command.labNo > 999)
        throw new Error("실습 번호를 확인해 주세요.");
      slide.kind = "lab";
      slide.labNo = command.labNo;
      break;
    }
    case "guide": {
      const slide = state.deck?.slides.find(s => s.slideNo === command.slideNo);
      if (!slide || slide.kind !== "lab") throw new Error("실습 슬라이드를 먼저 선택해 주세요.");
      if (typeof command.markdown !== "string" || !command.markdown.trim())
        throw new Error("가이드 내용이 비어 있어요.");
      if (Buffer.byteLength(command.markdown, "utf8") > 200 * 1024)
        throw new Error("가이드는 200KB 이하로 올려주세요.");
      slide.guide = command.markdown.replace(/^\uFEFF/, "").trim();
      if (state.deck) state.deck.updatedAt = Date.now();
      break;
    }

    // ── 실습 결과물 ─────────────────────────────────────────────────
    case "addPost": {
      const slide = state.deck?.slides.find(s => s.slideNo === command.slideNo);
      if (!slide || slide.kind !== "lab") throw new Error("실습 슬라이드가 아니에요.");
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(command.ownerId)) throw new Error("올린 사람을 확인하지 못했어요.");
      const description = command.description.trim().slice(0, 2000);
      const imageUrl = command.imageUrl?.trim() ?? null;
      if (!description && !imageUrl) throw new Error("설명을 적거나 이미지를 올려주세요.");
      // 이미지는 이 서버가 내주는 주소만 받는다 (바깥 주소를 그대로 띄우지 않는다)
      if (imageUrl && !/^\/(api\/image\/[a-z0-9]{8,64}|samples\/gallery\/lab-\d+\.png)$/.test(imageUrl))
        throw new Error("이미지 주소를 확인해 주세요.");
      if (state.posts.filter(p => p.slideNo === command.slideNo).length >= 200)
        throw new Error("이 실습에는 결과물이 너무 많아요.");
      state.posts.push({
        id: `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
        slideNo: command.slideNo,
        authorName: command.authorName.trim().slice(0, 40),
        description, imageUrl, ownerId: command.ownerId, likes: [], ...(command.review === true ? { review: true } : {}), createdAt: Date.now(),
      });
      break;
    }
    case "likePost": {
      const post = state.posts.find(p => p.id === command.postId);
      if (!post) throw new Error("결과물을 찾지 못했어요.");
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(command.ownerId)) throw new Error("누가 눌렀는지 확인하지 못했어요.");
      const likes = post.likes ?? [];
      if (!likes.includes(command.ownerId) && likes.length >= MAX_PER_ITEM)
        throw new Error(`좋아요는 ${MAX_PER_ITEM}개까지 누를 수 있어요.`);
      // 다시 누르면 취소 — 한 사람이 여러 번 눌러도 하나로 센다
      post.likes = likes.includes(command.ownerId)
        ? likes.filter(l => l !== command.ownerId)
        : [...likes, command.ownerId];
      break;
    }
    case "removePost": {
      const post = state.posts.find(p => p.id === command.postId);
      if (!post) break;
      // 강사는 무엇이든 지울 수 있고, 학생은 자기가 올린 것만. 예시는 아무도 못 지운다.
      if (post.ownerId === SEED_OWNER) throw new Error("강사 예시는 지울 수 없어요.");
      if (!teacher && post.ownerId !== command.ownerId) throw new Error("내가 올린 결과물만 지울 수 있어요.");
      state.posts = state.posts.filter(p => p.id !== command.postId);
      break;
    }
    // ── 학생별 집계 · AI 결과 ────────────────────────────────────────
    // CLS-77 (2026-12-11 사용자 「테스트계정으로 들어간 학생들 기록이 남아있어서 그걸 지우고싶어」): 학생이 남긴 것만 비운다. 교안·판서·설정은 그대로
    case "clearStudents": {
      state.responses = []; state.posts = []; state.reactions = []; state.surveyResponses = []; state.wordResponses = [];
      state.roster = {}; state.studentReport = null;
      break;
    }
    case "identify": {
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(command.responderId) || typeof command.name !== "string") throw new Error("이름을 확인해 주세요.");
      const name = command.name.normalize("NFKC").trim().slice(0, 30);
      if (!name || /[\u0000-\u001f]/.test(name)) throw new Error("이름을 확인해 주세요.");
      const roster = state.roster ?? {};
      if (roster[command.responderId]?.name === name) break;
      if (!roster[command.responderId] && Object.keys(roster).length >= 500) throw new Error("이 수업에는 학생을 더 등록할 수 없어요.");
      state.roster = { ...roster, [command.responderId]: { ...roster[command.responderId], name, at: Date.now() } };
      break;
    }
    case "look": {
      if (!validResponder(command.responderId) || !isLookKey(command.look)) throw new Error("캐릭터를 확인해 주세요.");
      const roster = state.roster ?? {};
      if (roster[command.responderId]?.look === command.look) break;
      if (!roster[command.responderId] && Object.keys(roster).length >= 500) throw new Error("이 수업에는 학생을 더 등록할 수 없어요.");
      // 이름은 아직 없을 수 있다 — 채팅 입장·결과물에서 이름을 적으면 그때 붙는다
      state.roster = { ...roster, [command.responderId]: { ...(roster[command.responderId] ?? { name: "", at: Date.now() }), look: command.look } };
      break;
    }
    case "setLabFeedback": {
      if (!Array.isArray(command.items) || command.items.length > 200) throw new Error("피드백을 확인해 주세요.");
      for (const { postId, feedback } of command.items) {
        const post = state.posts.find(p => p.id === postId);
        if (!post || typeof feedback !== "string" || !feedback.trim()) continue;
        post.aiFeedback = feedback.trim().slice(0, 400);
      }
      break;
    }
    case "setStudentReport": {
      const r = command.report;
      if (!r || !Array.isArray(r.journals) || r.journals.length > 500 || typeof r.overview !== "string") throw new Error("리포트를 확인해 주세요.");
      // 다시 분석해도 강사가 적은 관찰 메모는 남긴다
      const notes = new Map((state.studentReport?.journals ?? []).filter(j => j.teacherNote).map(j => [maskJournalKey(state.teacherToken, j.key), j.teacherNote!]));
      state.studentReport = { ...r, journals: r.journals.map(j => (notes.has(j.key) ? { ...j, teacherNote: notes.get(j.key) } : j)) };
      break;
    }
    case "updateJournal": {
      const journal = state.studentReport?.journals.find(j => maskJournalKey(state.teacherToken, j.key) === command.key);
      if (!state.studentReport || !journal) throw new Error("일지를 찾지 못했어요. 먼저 «학생 성향 분석»을 눌러 주세요.");
      const draft = cleanJournalDraft(command.draft);
      if (!draft.summary) throw new Error("요약은 비워 둘 수 없어요.");
      Object.assign(journal, draft, command.refined ? { refinedAt: Date.now() } : { editedAt: Date.now() });
      break;
    }
    default: throw new Error("지원하지 않는 요청입니다.");
  }
}

/** 지난 섹션에서 학생이 할 수 있는 것 — 복습 답·결과물과 그 뒷정리만 */
const isReviewAction = (c: LiveCommand) =>
  c.action === "likePost" || c.action === "removePost" || c.action === "identify" || ((c.action === "respond" || c.action === "addPost") && c.review === true);

/** 원래 수업(섹션 목록이 있는 기록)을 고친다. change가 false를 주면 저장하지 않는다 */
async function changeMain(mainId: string, change: (main: Stored) => boolean | void): Promise<Stored> {
  for (let attempt = 0; attempt < RETRIES; attempt += 1) {
    const raw = await kv().get(key(mainId));
    const main = parse(raw);
    if (!main) throw new Error("열린 수업을 찾지 못했습니다.");
    if (change(main) === false) return main;
    main.switchNo = (main.switchNo ?? 0) + 1;
    if (await kv().compareAndSet(key(mainId), raw, JSON.stringify(main))) { forget(mainId); return main; }
  }
  throw new Error("같은 순간에 요청이 몰렸어요. 다시 한 번 눌러 주세요.");
}

const recordsOf = (s: Stored) => s.responses.length + (s.posts?.length ?? 0) + (s.surveyResponses?.length ?? 0) + (s.wordResponses?.length ?? 0);
/** 그 섹션에서 이름별로 모은 점수 — 지나간 섹션이라 정답이 모두 공개된 것으로 센다 */
const scoresOf = (s: Stored) => Object.fromEntries(liveRanking({ ...s, session: { ...s.session, revealAnswer: true } }, "", Infinity).map(r => [r.name, r.score]));

type PeriodCommand = Extract<LiveCommand, { action: "addPeriod" | "openPeriod" | "renamePeriod" | "removePeriod" }>;
const PERIOD_ACTIONS: ReadonlySet<LiveCommand["action"]> = new Set(["addPeriod", "openPeriod", "renamePeriod", "removePeriod"]);

async function changePeriods(id: string, token: string, command: PeriodCommand): Promise<void> {
  const mainId = parentOf(id), own = ownPeriod(mainId);
  const first = parse(await kv().get(key(mainId)));
  if (!first || !isTeacher(first, token)) throw new Error("이 수업을 연 강사 화면에서만 변경할 수 있습니다.");
  const known = (main: Stored, periodId: string) => {
    const found = main.periods?.find(p => p.id === periodId);
    if (!found) throw new Error("섹션을 찾지 못했어요. 새로고침 후 다시 시도해 주세요.");
    return found;
  };

  switch (command.action) {
    case "addPeriod": {
      if (mainId.length > 40) throw new Error("이 수업 코드에는 섹션을 더할 수 없어요.");
      const label = command.label === undefined ? null : cleanLabel(command.label);
      if ((first.periods?.length ?? 1) >= MAX_PERIODS) throw new Error(`섹션은 ${MAX_PERIODS}개까지 만들 수 있어요.`);
      const start = (main: Stored): PeriodMeta[] => main.periods?.length ? main.periods
        : [{ id: own, label: "섹션 1", name: main.session.pdfName, slides: main.session.totalSlides, openedAt: Date.now() }];
      const number = nextNumber(start(first));
      const made = `${mainId}${SEP}${number}${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
      // 자리를 먼저 만들고 목록에 올린다 — 목록에는 있는데 열리지 않는 섹션이 생기지 않게
      await kv().compareAndSet(key(made), null, JSON.stringify(blankPeriod(first)));
      try {
        await changeMain(mainId, main => {
          const periods = start(main);
          if (nextNumber(periods) !== number) throw new Error("다른 화면에서도 섹션을 만들고 있어요. 다시 한 번 눌러 주세요.");
          main.periods = [...periods, { id: made, label: label ?? `섹션 ${periods.length + 1}`, name: null, slides: 0, openedAt: null }];
          main.currentPeriod ??= own;
        });
      } catch (error) { await kv().del([key(made)]); throw error; }
      return;
    }
    case "renamePeriod": {
      const label = cleanLabel(command.label);
      await changeMain(mainId, main => { known(main, command.periodId).label = label; });
      return;
    }
    case "removePeriod": {
      const { periodId } = command;
      if (periodId === own) throw new Error("첫 섹션은 지울 수 없어요.");
      known(first, periodId);
      const doc = parse(await kv().get(key(periodId)));
      if (doc && recordsOf(doc) > 0) throw new Error("학생 답이나 결과물이 있는 섹션은 지울 수 없어요.");
      await changeMain(mainId, main => {
        if ((main.currentPeriod ?? own) === periodId) throw new Error("지금 진행 중인 섹션은 지울 수 없어요. 다른 섹션으로 바꾼 뒤 지워 주세요.");
        main.periods = main.periods?.filter(p => p.id !== periodId);
      });
      await kv().del([...await kv().keys(`backup:${periodId}:`), `backup-index:${periodId}`, key(periodId)]);
      forget(periodId);
      return;
    }
    case "openPeriod": {
      const { periodId } = command;
      known(first, periodId);
      const from = await freshPlace(mainId);
      if (!from) throw new Error("열린 수업을 찾지 못했습니다.");
      if (from.doc === periodId) return;
      const left = from.state, scores = scoresOf(left);
      // 수업 전체에 걸린 설정과 학생 이름은 새 섹션으로 이어 준다
      const carry = (to: Stored) => {
        if (!to.session.pdfKey) throw new Error("이 섹션에는 아직 자료가 없어요. 자료를 먼저 올려 주세요.");
        const { title = null, ranking, unlisted, timer, air } = left.session;
        to.session = { ...to.session, title, revealAnswer: false, activeActivityId: null, updatedAt: Date.now(),
          ...(ranking === undefined ? {} : { ranking }), ...(unlisted === undefined ? {} : { unlisted }), timer: timer ?? null, air: air ?? null };
        to.roster = { ...to.roster, ...left.roster };
        to.reactions = [];
        to.revision += 1;
      };
      if (periodId !== own) {
        let saved = false;
        for (let attempt = 0; attempt < RETRIES && !saved; attempt += 1) {
          const raw = await kv().get(key(periodId));
          const to = parse(raw);
          if (!to) throw new Error("이 섹션에는 아직 자료가 없어요. 자료를 먼저 올려 주세요.");
          carry(to);
          saved = await kv().compareAndSet(key(periodId), raw, JSON.stringify(to));
        }
        forget(periodId);
        if (!saved) throw new Error("같은 순간에 요청이 몰렸어요. 다시 한 번 눌러 주세요.");
      }
      const main = await changeMain(mainId, m => {
        const next = known(m, periodId), prev = m.periods!.find(p => p.id === from.doc);
        if (periodId === own) carry(m);
        if (prev) prev.scores = scores;
        next.openedAt ??= Date.now();
        m.currentPeriod = periodId;
      });
      const now = await freshPlace(mainId);
      await ringBell(mainId, now ? revisionOf(now) : viewRevision(main.switchNo, 0), true);
      return;
    }
  }
}

function blankPeriod(main: Stored): Stored {
  return { session: { ...initialSessionState, title: main.session.title ?? null }, deck: null, responses: [], posts: [], revision: 0, teacherToken: main.teacherToken };
}

/** trusted: 서버가 계정에서 직접 읽어 만든 명령(지금은 «look»만). 학생 요청 본문으로는 만들 수 없다 */
export async function execute(id: string, token: string, command: LiveCommand, viewerId = "", { trusted = false } = {}): Promise<LiveState> {
  if (!validId(id)) throw new Error("올바르지 않은 세션 코드입니다.");
  if (PERIOD_ACTIONS.has(command.action)) {
    await changePeriods(id, token, command as PeriodCommand);
    const place = await freshPlace(parentOf(id));
    if (!place) throw new Error("열린 수업을 찾지 못했습니다.");
    return publicState(place.state, true, viewerId, place);
  }
  // 수업 화면에서 학생 기록을 지우면 모든 섹션에서 지운다(CLS-137)
  if (command.action === "clearStudents" && !isPeriod(id)) {
    const main = parse(await kv().get(key(id)));
    if (main?.periods?.length && isTeacher(main, token)) {
      let last: LiveState | null = null;
      const now = main.currentPeriod ?? ownPeriod(id);
      for (const p of [...main.periods.filter(x => x.id !== now), ...main.periods.filter(x => x.id === now)]) last = await execute(p.id, token, command, viewerId);
      return last!;
    }
  }

  // 다른 응답이 먼저 저장되면 우리 쓰기가 거절된다 — 최신 상태를 다시 읽어 얹고 재시도한다.
  for (let attempt = 0; attempt < RETRIES; attempt += 1) {
    const raws = new Map<string, string | null>();
    const place = await locate(id, async k => { const r = await kv().get(key(k)); raws.set(k, r); return parse(r); });
    const store = place?.store ?? id;
    const raw = raws.get(store) ?? null;
    const state: Stored = place?.state ?? (() => {
      if (isPeriod(id) || STUDENT_ACTIONS.has(command.action) || !/^[a-zA-Z0-9_-]{20,100}$/.test(token))
        throw new Error("열린 수업을 찾지 못했습니다.");
      return { session: { ...initialSessionState }, deck: null, responses: [], posts: [], revision: 0, teacherToken: token } satisfies Stored;
    })();
    // 이 수업이 열리기 전 형식으로 저장돼 있을 수 있다
    state.posts ??= [];
    const before = structuredClone(state);

    const teacher = isTeacher(state, token);
    if (!STUDENT_ACTIONS.has(command.action) && !teacher && !(trusted && command.action === "look"))
      throw new Error("이 수업을 연 강사 화면에서만 변경할 수 있습니다.");

    // 강사 예시나 남의 가명을 자기 식별자인 것처럼 보내지 못하게
    const actor = actorOf(command);
    if (!teacher && (!validResponder(actor) || reservedResponder(actor))) throw new Error("참여자 정보를 확인해 주세요.");
    const viewer = viewerId || (typeof actor === "string" ? actor : "");
    const main = place?.main ?? null;
    // 지금 섹션이 아니면 학생은 복습만 할 수 있다. 아직 열지 않은 섹션은 볼 수도 없다
    if (!teacher && main && place && (!openedFor(place) || (place.doc !== (main.currentPeriod ?? ownPeriod(parentOf(id))) && !isReviewAction(command))))
      throw new Error("지금 진행 중인 섹션이 아니에요.");
    const view = () => publicState(state, teacher, viewer, place ? { doc: place.doc, main: main && (store === parentOf(id) ? state : main) } : undefined);

    if (command.action === "backup" && (!state.deck || state.backupRevision === state.revision)) return view();
    // 먼저 메모리에서만 적용해 본다 — 틀린 명령은 여기서 던져지고, 백업도 남지 않는다
    apply(store, state, command, teacher);
    if (command.action === "clearStudents" && main && store === parentOf(id)) state.periods?.forEach(p => { if (p.id === place!.doc) delete p.scores; });
    // 자료를 바꿔도 «마을에서 숨기기»는 그대로 둔다
    if (before.session.unlisted && state.session.unlisted === undefined) state.session.unlisted = true;
    const changed = JSON.stringify(state) !== JSON.stringify(before);
    if (!teacher) {
      // 바꾼 게 없으면(없는 글 지우기 등) 저장하지 않는다
      if (!changed) return view();
      // 줄이는 명령(지우기·취소)은 가득 찬 뒤에도 된다
      const size = stateBytes(state);
      if (size > MAX_STATE_BYTES && size > stateBytes(before)) throw new Error("이 수업에 모인 내용이 가득 찼어요. 강사님께 알려 주세요.");
    }
    // 학생은 올리고 지우기를 반복할 수 있으므로, 지우기 직전 백업은 강사 명령에만 남긴다 (학생 몫은 5분 자동 저장)
    const destructive = teacher && changed && DESTRUCTIVE.has(command.action);
    if (before.deck && (destructive || command.action === "backup" || Date.now() - (before.backupAt ?? 0) >= BACKUP_INTERVAL)) {
      // Await durable storage BEFORE the change is stored. A failed backup blocks the reset.
      await saveBackup(store, before, destructive ? `변경 전: ${command.action}` : "자동 저장");
      state.backupAt = Date.now();
      state.backupRevision = command.action === "backup" ? state.revision + 1 : state.revision;
    }
    state.revision += 1;
    state.session.updatedAt = Date.now();

    const next = JSON.stringify(state);
    if (await kv().compareAndSet(key(store), raw, next)) {
      // 방금 쓴 값을 그대로 기억해 둔다 — 바로 뒤에 오는 폴링이 저장소를 또 열지 않게
      cachedReads.set(store, { at: Date.now(), raw: next });
      if (!main || !place) { await ringBell(id, state.revision, teacher); return view(); }
      // 섹션 목록에 보이는 자료 이름·장 수가 달라졌으면 목록도 고친다. 기록을 지웠으면 점수도 지운다
      const mainId = parentOf(id);
      const row = main.periods!.find(p => p.id === place.doc);
      const cleared = command.action === "clearStudents" && !!row?.scores;
      if (store !== mainId && row && (row.name !== state.session.pdfName || row.slides !== state.session.totalSlides || cleared)) {
        place.main = await changeMain(mainId, m => {
          const mine = m.periods?.find(p => p.id === place.doc);
          if (!mine) return false;
          mine.name = state.session.pdfName; mine.slides = state.session.totalSlides;
          if (cleared) delete mine.scores;
        });
      }
      const now = { state, main: store === mainId ? state : place.main };
      if (place.doc === (now.main!.currentPeriod ?? ownPeriod(mainId))) await ringBell(mainId, revisionOf(now), teacher);
      return publicState(state, teacher, viewer, { doc: place.doc, main: now.main });
    }
    forget(store);
  }

  throw new Error("같은 순간에 요청이 몰렸어요. 다시 한 번 눌러 주세요.");
}

