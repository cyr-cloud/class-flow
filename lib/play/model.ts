// 레크레이션 (CLS-148, 2027-01-03 사용자 「매일 1교시마다 오피스에서 팀게임을 하고 콘텐츠를 하나씩 가이드해줄려고」 「수업과는 별도로 오피스존 or 덱으로 진행할수있게」
// 「실시간으로 어떤 팀이 몇점인지 판 끝날때마다 보여주는걸로」). 규칙과 점수는 모두 여기 있는 순수 함수로 센다. 저장은 lib/play/store.ts
export type Mult = 1 | 2 | 4;
export const MULTS: Mult[] = [1, 2, 4];
export interface QuizQuestion { q: string; c: string[]; a: number; x: Mult }
export interface Topic { t: string; x: Mult }
interface Base { id: string; title: string; seconds: number }
export type PlayItem = (Base & { kind: 'quiz'; questions: QuizQuestion[] }) | (Base & { kind: 'telepathy'; topics: Topic[] });
export interface PlayGuide { title: string; body: string; href: string }
export interface PlayPlan { teams: number; items: PlayItem[]; guide: PlayGuide | null }

export const KIND = {
  quiz: { icon: '🙋', name: '팀 퀴즈', rules: ['보기 넷 중 하나를 골라요. 한 번 고르면 바꿀 수 없어요', '팀원 중 한 명만 맞혀도 우리 팀 10점', '가장 먼저 맞힌 팀은 5점 더'] },
  telepathy: { icon: '🔮', name: '팀 텔레파시', rules: ['주제를 보고 떠오르는 단어 5개를 적어요', '팀원과 상의하지 않기! 말도 눈빛도 안 돼요', '서로 같은 단어를 적을수록 점수가 올라요. 모두 통하면 10점'] },
} as const;
export const QUIZ_POINT = 10, QUIZ_FIRST = 5, TELE_POINT = 10, TELE_WORDS = 5;
export const MAX_TEAMS = 12, MAX_ITEMS = 6, MAX_ROUNDS = 20, READY_MS = 3000, GRACE_MS = 2500;

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim().slice(0, max) : '');
const line = (v: unknown, max: number) => text(v, max * 2).replace(/\s+/g, ' ').slice(0, max);
const mult = (v: unknown): Mult => (v === 2 || v === 4 ? v : 1);
const whole = (v: unknown, lo: number, hi: number, or: number) => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : or);

/** 저장하기 전에 다듬는다. 비어 있거나 모자란 칸이 있으면 어디인지 알려 준다 */
export function cleanPlan(v: unknown): { ok: true; plan: PlayPlan } | { ok: false; message: string } {
  const p = v as Partial<PlayPlan> | null;
  if (!p || typeof p !== 'object' || !Array.isArray(p.items)) return { ok: false, message: '설정을 읽지 못했어요.' };
  if (p.items.length > MAX_ITEMS) return { ok: false, message: `게임은 하루 ${MAX_ITEMS}개까지 넣을 수 있어요.` };
  const items: PlayItem[] = [];
  for (const [n, raw] of p.items.entries()) {
    const it = raw as PlayItem, where = `${n + 1}번 게임`;
    if (!it || (it.kind !== 'quiz' && it.kind !== 'telepathy')) return { ok: false, message: `${where}의 종류를 골라 주세요.` };
    const base = { id: /^[a-z0-9-]{1,24}$/.test(it.id ?? '') ? it.id : `g${n + 1}`, title: line(it.title, 40) || KIND[it.kind].name, seconds: whole(it.seconds, 10, 180, it.kind === 'quiz' ? 20 : 60) };
    if (it.kind === 'quiz') {
      const list = Array.isArray(it.questions) ? it.questions.slice(0, MAX_ROUNDS) : [];
      if (!list.length) return { ok: false, message: `${where}에 문제를 하나 이상 넣어 주세요.` };
      const questions: QuizQuestion[] = [];
      for (const [i, q] of list.entries()) {
        const c = Array.isArray(q?.c) ? q.c.slice(0, 4).map((x) => line(x, 60)) : [];
        if (!line(q?.q, 160) || c.length !== 4 || c.some((x) => !x)) return { ok: false, message: `${where} ${i + 1}번 문제의 문제와 보기 4개를 모두 적어 주세요.` };
        if (new Set(c).size !== 4) return { ok: false, message: `${where} ${i + 1}번 문제에 같은 보기가 있어요.` };
        questions.push({ q: line(q.q, 160), c, a: whole(q.a, 0, 3, 0), x: mult(q.x) });
      }
      items.push({ ...base, kind: 'quiz', questions });
    } else {
      const topics = (Array.isArray(it.topics) ? it.topics : []).slice(0, MAX_ROUNDS).map((t) => ({ t: line(t?.t, 40), x: mult(t?.x) })).filter((t) => t.t);
      if (!topics.length) return { ok: false, message: `${where}에 주제를 하나 이상 넣어 주세요.` };
      items.push({ ...base, kind: 'telepathy', topics });
    }
  }
  const g = p.guide, title = line(g?.title, 60), href = line(g?.href, 300);
  if (href && !/^(https:\/\/|\/[^/])/.test(href)) return { ok: false, message: '콘텐츠 안내의 링크는 https:// 또는 / 로 시작해야 해요.' };
  return { ok: true, plan: { teams: whole(p.teams, 2, MAX_TEAMS, 10), items, guide: title ? { title, body: text(g?.body, 600), href } : null } };
}

export const roundsOf = (it: PlayItem) => (it.kind === 'quiz' ? it.questions.length : it.topics.length);
export const multOf = (it: PlayItem, r: number): Mult => (it.kind === 'quiz' ? it.questions[r].x : it.topics[r].x);

/** 지금 어디인지: 모이기 → 게임 소개 → 문제 → 결과 → … → 콘텐츠 안내 → 끝 */
export type Step = { at: 'lobby' | 'guide' | 'done' } | { at: 'intro'; item: number } | { at: 'ask' | 'result'; item: number; round: number };
export function nextStep(plan: PlayPlan, s: Step): Step {
  const after = (item: number): Step => (item < plan.items.length ? { at: 'intro', item } : plan.guide ? { at: 'guide' } : { at: 'done' });
  if (s.at === 'lobby') return after(0);
  if (s.at === 'intro') return { at: 'ask', item: s.item, round: 0 };
  if (s.at === 'ask') return { at: 'result', item: s.item, round: s.round };
  if (s.at === 'result') return s.round + 1 < roundsOf(plan.items[s.item]) ? { at: 'ask', item: s.item, round: s.round + 1 } : after(s.item + 1);
  return { at: 'done' };
}

/** team이 -1이면 아직 팀이 없다(초대를 기다리는 사람) */
export interface Player { pid: string; name: string; team: number }
export interface Answer { pid: string; team: number; at: number; choice?: number; words?: string[] }
export interface TeamResult { team: number; gained: number; sent: number; /** 퀴즈: 맞힌 사람 수 */ right?: number; first?: boolean; /** 텔레파시: 통한 정도(0~100)와 겹친 단어 */ match?: number; words?: { w: string; n: number }[] }
export type RoundResult = { kind: 'quiz'; x: Mult; answer: number; counts: number[]; rows: TeamResult[] } | { kind: 'telepathy'; x: Mult; rows: TeamResult[] };

/** 띄어쓰기, 문장부호, 대소문자만 다르면 같은 단어 */
export const sameKey = (w: string) => w.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}+#]/gu, '');
export function cleanWords(v: unknown): string[] {
  const out: string[] = [], seen = new Set<string>();
  for (const raw of Array.isArray(v) ? v.slice(0, TELE_WORDS) : []) {
    const w = line(raw, 20), k = sameKey(w);
    if (k && !seen.has(k)) { seen.add(k); out.push(w); }
  }
  return out;
}

const byTeam = (list: Answer[]) => { const m = new Map<number, Answer[]>(); for (const a of list) m.set(a.team, [...(m.get(a.team) ?? []), a]); return m; };

export function scoreQuiz(q: QuizQuestion, answers: Answer[]): RoundResult {
  const ok = answers.filter((a) => a.choice === q.a).sort((a, b) => a.at - b.at), first = ok[0]?.team;
  const rows = [...byTeam(answers)].map(([team, list]) => {
    const right = list.filter((a) => a.choice === q.a).length, isFirst = team === first;
    return { team, sent: list.length, right, first: isFirst, gained: right ? (QUIZ_POINT + (isFirst ? QUIZ_FIRST : 0)) * q.x : 0 };
  }).sort((a, b) => a.team - b.team);
  return { kind: 'quiz', x: q.x, answer: q.a, counts: q.c.map((_, i) => answers.filter((a) => a.choice === i).length), rows };
}

/** 낸 팀원끼리 둘씩 비교해 겹친 단어 비율을 평균 낸다. 3명인 팀과 4명인 팀이 같은 조건이 된다 */
export function scoreTelepathy(x: Mult, answers: Answer[], hide: (w: string) => boolean = () => false): RoundResult {
  const rows = [...byTeam(answers)].map(([team, list]) => {
    const sets = list.map((a) => new Set((a.words ?? []).map(sameKey)));
    let sum = 0, pairs = 0;
    for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) { pairs++; sum += [...sets[i]].filter((k) => sets[j].has(k)).length / TELE_WORDS; }
    const match = pairs ? Math.round((sum / pairs) * 100) : 0;
    const count = new Map<string, { w: string; n: number }>();
    for (const a of list) for (const w of a.words ?? []) { const k = sameKey(w), had = count.get(k); if (had) had.n++; else count.set(k, { w, n: 1 }); }
    const words = [...count.values()].filter((w) => w.n > 1 && !hide(w.w)).sort((a, b) => b.n - a.n || a.w.localeCompare(b.w, 'ko')).slice(0, TELE_WORDS);
    // 조금이라도 통했으면 적어도 1점
    return { team, sent: list.length, match, words, gained: (match ? Math.max(1, Math.round((match / 100) * TELE_POINT)) : 0) * x };
  }).sort((a, b) => b.match - a.match || a.team - b.team);
  return { kind: 'telepathy', x, rows };
}

export interface BoardRow { team: number; score: number; before: number; rank: number; was: number }
/** 점수판. 같은 점수는 같은 등수이고, before를 주면 이번 판 전의 점수와 등수도 같이 준다 */
export function boardOf(teams: number[], scores: Record<string, number>, before: Record<string, number> = scores): BoardRow[] {
  const s = (t: number) => scores[t] ?? 0, b = (t: number) => before[t] ?? 0;
  const rank = (of: (t: number) => number, t: number) => 1 + teams.filter((o) => of(o) > of(t)).length;
  return teams.map((team) => ({ team, score: s(team), before: b(team), rank: rank(s, team), was: rank(b, team) })).sort((x, y) => x.rank - y.rank || x.team - y.team);
}
/** 점수판에 나오는 팀: 들어온 사람이 있거나 점수가 있는 팀 */
export const activeTeams = (players: { team: number }[], scores: Record<string, number>, total: number) =>
  Array.from({ length: total }, (_, i) => i).filter((t) => (scores[t] ?? 0) > 0 || players.some((p) => p.team === t));

/** 화면이 받는 모습. 정답과 다음 주제는 결과가 나오기 전까지 들어 있지 않다 */
export interface PlayView {
  code: string; rev: number; now: number; course: string; teams: string[]; active: number[];
  step: Step; item: { no: number; total: number; kind: PlayItem['kind']; title: string; rounds: number; seconds: number } | null;
  round: { no: number; x: Mult; q: string; c?: string[] } | null;
  startsAt: number; endsAt: number; scores: Record<string, number>; before: Record<string, number>; result: RoundResult | null; guide: PlayGuide | null;
  /** 들어온 학생 본인에게만: 나, 받은 초대, 우리 팀원, 아직 팀이 없는 사람 */
  me?: { pid: string; name: string; team: number; invites: { team: number; by: string }[]; mates: string[]; free: { pid: string; name: string; invited: boolean }[]; made: number[] } | null;
  /** 강사에게만 */
  host?: { players: Player[]; sent: Record<string, number>; office: boolean };
}
export const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
export const DAY_LABEL = (day: string) => { const d = new Date(`${day}T00:00:00Z`); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
