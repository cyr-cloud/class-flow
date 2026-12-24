// 오피스 조별 퀴즈(GAME-284, 2026-12-24 사용자 「초반에 조끼리 앞의 내용 복습겸 강사 퀴즈 맞추기」 「조에서 한명이라도 맞추면 그 조에 점수」
// 「이 사장 자리에 앉으면 조별 퀴즈 낼수있게」). 마을 서버 메모리에만 있고 저장하지 않는다.
// 점수는 여기서만 센다 — 학생 앱은 고른 번호만 보내고, 정답은 공개 전까지 아무에게도 보내지 않는다.
// 규칙: 한 문항에서 조원 중 한 명이라도 맞히면 그 조 +1(여러 명이 맞혀도 1). 가장 먼저 맞힌 조는 +1 더(출제자가 끌 수 있다).
// 한 번 고르면 바꿀 수 없다. 사람은 입장권 id로만 안다.
// 배수(2026-12-24 「x2배, x4배 문제도 있게 하면 역전도 가능」): 문항마다 x1 · x2 · x4. 맞힌 점수와 먼저 맞힌 보너스 모두에 곱한다.

export const TQ_CHOICES = 4;
export const TQ_MAX_QUESTION = 200;
export const TQ_MAX_CHOICE = 80;
export const TQ_MULTS = [1, 2, 4];

const text = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** 출제자가 보낸 문항을 다듬는다. 모양이 틀리면 null */
export function cleanQuestion(q) {
  if (!q || typeof q !== 'object') return null;
  const question = text(q.question, TQ_MAX_QUESTION);
  const choices = Array.isArray(q.choices) ? q.choices.slice(0, TQ_CHOICES).map((c) => text(c, TQ_MAX_CHOICE)) : [];
  const answer = Number(q.answer);
  if (!question || choices.length !== TQ_CHOICES || choices.some((c) => !c) || !Number.isInteger(answer) || answer < 0 || answer >= TQ_CHOICES) return null;
  const x = q.x === undefined ? 1 : Number(q.x);
  if (!TQ_MULTS.includes(x)) return null;
  return { question, choices, answer, x };
}

/** 새 판. teams는 고를 수 있는 조 id 목록 */
export function newTeamQuiz({ host, teams, bonus = true }) {
  return { host, teams: [...teams], bonus: bonus !== false, scores: {}, played: [], no: 0, current: null, phase: 'idle', last: null };
}

/** 다음 문항을 낸다. 공개 전 문항이 있으면 못 낸다 */
export function askQuestion(game, q, t) {
  if (game.phase === 'ask') return { ok: false, error: '지금 문항의 정답을 먼저 공개해 주세요.' };
  if (game.phase === 'done') return { ok: false, error: '끝난 판이에요. 새로 시작해 주세요.' };
  const c = cleanQuestion(q);
  if (!c) return { ok: false, error: '문제와 보기 4개, 정답을 모두 넣어 주세요.' };
  game.no += 1;
  game.current = { no: game.no, ...c, at: t, picks: new Map() };
  game.phase = 'ask';
  game.last = null;
  return { ok: true };
}

/** 학생이 고른다. team은 서버가 정한(팀 구역) 조 또는 학생이 고른 조. 한 번 고르면 끝 */
export function pickAnswer(game, who, team, choice, t) {
  const q = game.current;
  if (game.phase !== 'ask' || !q) return { ok: false, error: '지금은 고를 수 있는 문항이 없어요.' };
  if (who === game.host) return { ok: false, error: '출제자는 고를 수 없어요.' };
  if (q.picks.has(who)) return { ok: false, error: '이미 골랐어요. 한 번 고르면 바꿀 수 없어요.' };
  if (!game.teams.includes(team)) return { ok: false, error: '조를 먼저 골라 주세요.' };
  if (!Number.isInteger(choice) || choice < 0 || choice >= TQ_CHOICES) return { ok: false, error: '보기를 골라 주세요.' };
  q.picks.set(who, { team, choice, at: t });
  if (!game.played.includes(team)) game.played.push(team);
  return { ok: true };
}

/** 한 문항 채점(순수 함수). picks: [{ team, choice, at }] */
export function scoreQuestion(picks, answer, bonus, x = 1) {
  const teams = new Map();
  let first = null;
  for (const p of picks) {
    const row = teams.get(p.team) ?? { team: p.team, picked: 0, right: 0, firstAt: Infinity };
    row.picked += 1;
    if (p.choice === answer) { row.right += 1; row.firstAt = Math.min(row.firstAt, p.at); }
    teams.set(p.team, row);
  }
  for (const row of teams.values()) if (row.right && (!first || row.firstAt < first.firstAt)) first = row;
  const rows = [...teams.values()].map((r) => ({ team: r.team, picked: r.picked, right: r.right, correct: r.right > 0, first: bonus && r === first, gained: ((r.right > 0 ? 1 : 0) + (bonus && r === first ? 1 : 0)) * x }));
  return { rows, first: first?.team ?? null };
}

/** 정답 공개: 점수를 더하고 결과를 남긴다 */
export function revealQuestion(game) {
  const q = game.current;
  if (game.phase !== 'ask' || !q) return { ok: false, error: '공개할 문항이 없어요.' };
  const before = { ...game.scores };
  const { rows, first } = scoreQuestion([...q.picks.values()], q.answer, game.bonus, q.x);
  for (const r of rows) if (r.gained) game.scores[r.team] = (game.scores[r.team] ?? 0) + r.gained;
  game.last = { no: q.no, x: q.x, question: q.question, choices: q.choices, answer: q.answer, rows, first, before, counts: q.choices.map((_, i) => [...q.picks.values()].filter((p) => p.choice === i).length) };
  game.phase = 'reveal';
  return { ok: true, result: game.last };
}

/** 순위(같은 점수는 같은 등수). 점수가 없는 조는 뺀다 */
export function ranking(scores) {
  const list = Object.entries(scores).filter(([, s]) => s > 0).map(([team, score]) => ({ team, score })).sort((a, b) => b.score - a.score || a.team.localeCompare(b.team, 'en', { numeric: true }));
  let rank = 0, prev = null;
  return list.map((r, i) => { if (r.score !== prev) { rank = i + 1; prev = r.score; } return { ...r, rank }; });
}

/** 끝내기: 공개 안 한 문항은 점수 없이 닫는다 */
export function endTeamQuiz(game) {
  game.phase = 'done';
  game.current = null;
  return ranking(game.scores);
}

/** 모두에게 보내는 모습. 정답은 공개 뒤(last)에만 들어 있다. mine은 그 사람이 고른 것 */
export function teamQuizView(game, who) {
  if (!game) return null;
  const q = game.current, mine = q && who ? q.picks.get(who) : null;
  const answered = {};
  if (q) for (const p of q.picks.values()) answered[p.team] = (answered[p.team] ?? 0) + 1;
  return {
    phase: game.phase, no: game.no, bonus: game.bonus, host: game.hostPid ?? null, teams: game.teams, scores: game.scores, played: game.played,
    ...(game.phase === 'ask' && q ? { question: { no: q.no, x: q.x, question: q.question, choices: q.choices }, answered, total: q.picks.size } : {}),
    ...(mine ? { mine: { team: mine.team, choice: mine.choice } } : {}),
    ...(game.last ? { last: game.last } : {}),
    ...(game.phase === 'done' ? { final: ranking(game.scores) } : {}),
  };
}
