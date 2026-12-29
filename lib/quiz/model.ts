// 강아지 퀴즈 (GAME-49). 정답은 DB에만 있고, 브라우저에는 섞은 보기만 온다.
export type QuizState =
  | { state: 'ask'; right: number; limit: number; id: string; kind: string; question: string; options: string[]; bonus?: boolean; removed?: number[] }
  | { state: 'wrong' | 'done' | 'full' | 'empty'; right: number; limit: number; bonus?: boolean };
/** removed: 쇠 · 물의 가호가 지운 오답 보기들(1~4). retry: 물의 가호로 한 번 더 고를 수 있다(정답·해설은 아직 없음) */
/** bonus: 발자국 2배. 오피스·중세·숲은 그 컬렉션 캐릭터로(GAME-73), 마을 강아지는 직업 의상을 입고(GAME-130) */
export interface QuizResult { correct: boolean; retry?: boolean; removed?: number[]; answer: number; why: string; gained: number; woodBonus?: number; right: number; limit: number; bonus?: boolean }

export const QUIZ_STATUS = { draft: '확인 전', on: '나오는 중', off: '내림' } as const;
export type QuizStatus = keyof typeof QUIZ_STATUS;
export interface QuizQuestion { id: string; topic: string; kind: string; question: string; options: string[]; answer: number; why: string; source: string; status: QuizStatus; until: string | null }

/** 문제 번호 앞자리로 주제를 안다. T는 주간 트렌드(AI 기초 마을), Z7은 마케팅(오피스 공간) */
const TOPICS: Record<string, string> = { Z1: 'ai-basic', Z2: 'ai-basic', T: 'ai-basic', Z3: 'python', Z4: 'data', Z5: 'cloud', Z6: 'agent', Z7: 'marketing' };
export const topicOf = (id: string): string | null => TOPICS[id.startsWith('T') ? 'T' : id.slice(0, 2)] ?? null;

/** 따옴표와 줄바꿈이 있는 CSV */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  const t = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

/** 문제 CSV를 DB에 넣을 모양으로. 트렌드(주차가 있는 것)는 4주 뒤까지만 낸다 */
export function quizRows(text: string): { rows: Omit<QuizQuestion, 'status'>[]; error: string } {
  const [head, ...body] = parseCsv(text);
  const at = (name: string) => head?.indexOf(name) ?? -1;
  const need = ['번호', '유형', '문제', '①', '②', '③', '④', '정답 번호', '해설'];
  const missing = need.filter((n) => at(n) < 0);
  if (missing.length) return { rows: [], error: `칸 이름이 없어요: ${missing.join(', ')}` };
  const rows: Omit<QuizQuestion, 'status'>[] = [];
  for (const [i, r] of body.entries()) {
    const get = (n: string) => (at(n) < 0 ? '' : (r[at(n)] ?? '').trim());
    const id = get('번호'), options = ['①', '②', '③', '④'].map(get), answer = Number(get('정답 번호')), topic = topicOf(id), week = get('주차');
    const bad = !/^[A-Z][A-Z0-9-]{1,19}$/.test(id) || !topic ? '번호' : !get('문제') ? '문제' : options.some((o) => !o) || new Set(options).size < 4 ? '보기 네 개' : !(Number.isInteger(answer) && answer >= 1 && answer <= 4) ? '정답 번호' : week && Number.isNaN(Date.parse(week)) ? '주차' : '';
    if (bad) return { rows: [], error: `${i + 2}번째 줄의 ${bad}를 확인해 주세요.` };
    const until = week ? new Date(Date.parse(week) + 28 * 86400000).toISOString().slice(0, 10) : null;
    rows.push({ id, topic: topic!, kind: get('유형') || '개념', question: get('문제'), options, answer, why: get('해설'), source: get('근거') || get('존').slice(0, 60), until });
  }
  if (!rows.length) return { rows: [], error: '문제가 없어요.' };
  if (rows.length > 300) return { rows: [], error: '한 번에 300개까지 넣을 수 있어요.' };
  if (new Set(rows.map((r) => r.id)).size < rows.length) return { rows: [], error: '번호가 겹치는 문제가 있어요.' };
  return { rows, error: '' };
}
