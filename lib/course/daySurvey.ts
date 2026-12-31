// 차시 사후 설문과 자료 잠금 규칙 (CLS-117). 화면 · DB 없이 시험할 수 있는 순수 계산만 둔다.
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface SurveyGate {
  day_id: string; course_id: string; live: boolean;
  enabled: boolean; // 사후 설문을 받는지
  deck_open: boolean; guide_open: boolean; // 강사의 공개 버튼(CLS-118)
  guide_from: string | null; guide_to: string | null; survey_from: string | null; survey_to: string | null;
  open_lessons: number[];
  ask_contact?: boolean; // 이메일과 소식 받기를 받는 차시(CLS-122)
}

/** why: 왜 열렸거나(off · public · done · class · manager) 잠겼는지(before · survey · closed · private) */
export interface PartView { open: boolean; why: 'off' | 'public' | 'manager' | 'done' | 'class' | 'before' | 'survey' | 'closed' | 'private' }
export interface GateView { deck: PartView; guide: PartView; surveyOpen: boolean }

const within = (now: number, from: string | null, to: string | null) => !!from && !!to && now >= Date.parse(from) && now < Date.parse(to);

export function gateView(gate: SurveyGate | null, who: { done: boolean; manager: boolean }, now = Date.now()): GateView {
  if (!gate) return { deck: { open: true, why: 'off' }, guide: { open: true, why: 'off' }, surveyOpen: false };
  const surveyOpen = gate.enabled && within(now, gate.survey_from, gate.survey_to);
  const base: PartView = who.done ? { open: true, why: 'done' }
    : gate.live || within(now, gate.guide_from, gate.guide_to) ? { open: true, why: 'class' }
    : who.manager ? { open: true, why: 'manager' }
    : { open: false, why: !gate.enabled ? 'private' : now < Date.parse(gate.guide_from!) ? 'before' : surveyOpen ? 'survey' : 'closed' };
  const part = (on: boolean): PartView => (on ? { open: true, why: 'public' } : base);
  return { deck: part(gate.deck_open), guide: part(gate.guide_open), surveyOpen };
}

// 설문을 보낸 사람 표시: «답 번호.서명». 차시가 서명에 들어가 다른 차시에는 못 쓴다
const ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const sign = (secret: string, dayId: string, answer: string) =>
  createHmac('sha256', secret).update(`day-survey:${dayId}:${answer}`).digest('base64url');

export const surveyCookieName = (dayId: string) => `cf_ds_${dayId.replace(/-/g, '')}`;
export const makeSurveyToken = (secret: string, dayId: string, answer: string) => `${answer}.${sign(secret, dayId, answer)}`;

export function checkSurveyToken(secret: string, dayId: string, value: string | undefined | null): boolean {
  const m = typeof value === 'string' ? new RegExp(`^(${ID})\\.([A-Za-z0-9_-]{20,100})$`).exec(value) : null;
  if (!m || !secret) return false;
  const want = Buffer.from(sign(secret, dayId, m[1]));
  const got = Buffer.from(m[2]);
  return want.length === got.length && timingSafeEqual(want, got);
}

const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, 1000) : '');

export function parseSurveyAnswer(f: Record<string, unknown>, contact = false) {
  const email = clean(f.email).toLowerCase();
  const news = f.news === 'yes' ? true : f.news === 'no' ? false : null;
  if (contact && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return { ok: false as const, message: '이메일 주소를 확인해 주세요.' };
  const rating = Number(f.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) return { ok: false as const, message: '만족도를 1점에서 10점 사이로 골라 주세요.' };
  const helpful = clean(f.helpful);
  if (!helpful) return { ok: false as const, message: '가장 도움이 되었던 내용을 적어 주세요.' };
  const improve = clean(f.improve);
  if (!improve) return { ok: false as const, message: '아쉬웠던 점을 적어 주세요. 없으면 「없음」이라고 적어도 돼요.' };
  if (contact && news === null) return { ok: false as const, message: '세미나 소식을 받을지 골라 주세요.' };
  // 클래스플로우 문항(CLS-130). 예전 화면을 열어 둔 사람은 이 칸이 없다 — 비어도 받는다
  const tool = Number(f.tool_rating);
  const tool_rating = Number.isInteger(tool) && tool >= 1 && tool <= 10 ? tool : null;
  return { ok: true as const, value: { rating, helpful, improve, tool_rating, wish: clean(f.wish), next_topic: clean(f.next_topic), email: contact ? email : null, news: contact ? news : null } };
}

export interface SurveyResult { rating: number; tool_rating: number | null; helpful: string; improve: string; next_topic: string; wish: string }

/** 결과 그래프: 평균과 10점부터 1점까지 명수 (CLS-130) */
export function scoreRows(values: number[]): { average: string; rows: [string, number][] } {
  return {
    average: values.length ? (values.reduce((n, v) => n + v, 0) / values.length).toFixed(1) : '0',
    rows: Array.from({ length: 10 }, (_, i) => 10 - i).map((n) => [`${n}점`, values.filter((v) => v === n).length]),
  };
}
/** 「없음」, 「.」처럼 내용이 없는 답은 결과 글 모음에서 뺀다 */
export const realAnswers = (list: string[]) => list.map((t) => t.trim()).filter((t) => t && !/^(없음|없어요?|없습니[다더당]|없네요|없다|x|-|\.+)[.!~ ]*$/i.test(t));

// 강사 설정 칸은 한국 시간(datetime-local)으로 적는다
export const toSeoulInput = (iso: string) => new Date(Date.parse(iso) + 9 * 3600_000).toISOString().slice(0, 16);
export function fromSeoulInput(v: unknown): string | null {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const t = Date.parse(`${v}:00+09:00`);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}
/** 12월 30일(수) 오후 7시 30분 — 서버마다 오전 · 오후 표기가 달라 직접 쓴다 */
export function seoulText(iso: string): string {
  const d = new Date(Date.parse(iso) + 9 * 3600_000);
  const h = d.getUTCHours(), m = d.getUTCMinutes();
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${'일월화수목금토'[d.getUTCDay()]}) ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ` ${m}분` : ''}`;
}

export function parseSurveySetting(f: Record<string, unknown>) {
  const [guide_from, guide_to, survey_from, survey_to] = [f.guide_from, f.guide_to, f.survey_from, f.survey_to].map(fromSeoulInput);
  if (!guide_from || !guide_to || !survey_from || !survey_to) return { ok: false as const, message: '시간 네 칸을 모두 채워 주세요.' };
  if (guide_from >= guide_to) return { ok: false as const, message: '자료를 닫는 시간이 여는 시간보다 늦어야 해요.' };
  if (survey_from > guide_to) return { ok: false as const, message: '설문은 자료를 닫기 전이나 닫을 때 열어 주세요. 그 사이에 아무것도 못 보는 시간이 생겨요.' };
  if (survey_from >= survey_to) return { ok: false as const, message: '설문을 닫는 시간이 여는 시간보다 늦어야 해요.' };
  const raw = typeof f.open_lessons === 'string' ? f.open_lessons.split(/[\s,]+/).filter(Boolean) : [];
  if (raw.length > 50 || raw.some((n) => !/^\d{1,4}$/.test(n))) return { ok: false as const, message: '늘 열어 둘 실습은 번호만 쉼표로 적어 주세요. 예: 1, 2' };
  return { ok: true as const, value: { guide_from, guide_to, survey_from, survey_to, open_lessons: [...new Set(raw.map(Number))], enabled: f.enabled === 'on' } };
}
