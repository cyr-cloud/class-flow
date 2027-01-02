import 'server-only';
// 레크레이션 한 판의 진행 (CLS-148). 진행 상태는 강사 명령만 바꾸고(play:), 학생 이름과 답은 사람마다 따로 적는다(playp: playa:).
// 40명이 같은 순간에 내도 서로의 답을 지우지 않는다. 끝내면 이름과 답은 바로 지운다.
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { hasBadWord } from '@/chat-server/badwords.mjs';
import { kv } from '@/lib/live/storage';
import { CODE_RE, cleanWords, GRACE_MS, multOf, nextStep, READY_MS, roundsOf, scoreQuiz, shortTeams, TEAM_SIZE, scoreTelepathy, type Answer, type Player, type PlayPlan, type PlayView, type RoundResult, type Step } from './model';

interface Stored {
  code: string; owner: string; /** 진행 열쇠의 해시(큰 화면과 오피스에서 같이 쓰게 네 개까지) */ host: string[]; dayId: string; course: string; plan: PlayPlan; teams: string[]; step: Step; rev: number; at: number;
  startsAt: number; endsAt: number; scores: Record<string, number>; before: Record<string, number>; result: RoundResult | null; seen: number[];
}
const DAY = 86400_000, OFFICE = 'playoffice:now', OFFICE_MS = 4 * 3600_000, AFTER_MS = 120_000;
const key = (code: string) => `play:${code}`;
const hash = (v: string) => createHash('sha256').update(v).digest('hex');
const roundKey = (s: Stored) => `playa:${s.code}:${'item' in s.step ? s.step.item : 0}-${'round' in s.step ? s.step.round : 0}:`;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

async function load(code: string): Promise<{ raw: string; state: Stored } | null> {
  if (!CODE_RE.test(code)) return null;
  const raw = await kv().get(key(code));
  return raw ? { raw, state: JSON.parse(raw) as Stored } : null;
}
// 학생 40명이 같은 상태를 되풀이해 물으므로 잠깐 기억한다
const memo = new Map<string, { at: number; state: Stored | null }>();
async function peek(code: string): Promise<Stored | null> {
  const had = memo.get(code);
  if (had && Date.now() - had.at < 500) return had.state;
  const state = (await load(code))?.state ?? null;
  memo.set(code, { at: Date.now(), state });
  if (memo.size > 50) memo.delete(memo.keys().next().value!);
  return state;
}
async function put(k: string, value: string) {
  for (let i = 0; i < 6; i++) if (await kv().compareAndSet(k, await kv().get(k), value)) return true;
  return false;
}
async function readAll<T>(prefix: string): Promise<T[]> { return (await kv().many(prefix)).map((v) => JSON.parse(v) as T); }
const wipe = async (prefix: string) => { const keys = await kv().keys(prefix); if (keys.length) await kv().del(keys); };
const wipePeople = (code: string) => Promise.all(['playp', 'playa', 'playi', 'playt'].map((k) => wipe(`${k}:${code}:`)));

/** 지난 판 지우기: 하루가 지난 판은 통째로. 새 판을 열 때와 밤마다 도는 정리에서 부른다 */
export async function purgePlays(now = Date.now()): Promise<number> {
  let gone = 0;
  for (const raw of await kv().many('play:')) {
    const s = JSON.parse(raw) as Stored;
    if (now - s.at < DAY) continue;
    await wipePeople(s.code); await kv().del([key(s.code)]); gone++;
  }
  return gone;
}

export async function createPlay(input: { owner: string; dayId: string; course: string; plan: PlayPlan; office: boolean }): Promise<{ code: string; host: string }> {
  await purgePlays().catch(() => 0);
  const host = randomBytes(24).toString('base64url');
  for (let i = 0; i < 8; i++) {
    const code = Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
    const state: Stored = { code, owner: input.owner, host: [hash(host)], dayId: input.dayId, course: input.course, plan: input.plan, teams: Array.from({ length: input.plan.teams }, (_, n) => `${n + 1}팀`), step: { at: 'lobby' }, rev: 1, at: Date.now(), startsAt: 0, endsAt: 0, scores: {}, before: {}, result: null, seen: [] };
    if (!(await kv().compareAndSet(key(code), null, JSON.stringify(state)))) continue;
    await put(`playday:${input.dayId}`, JSON.stringify(code));
    if (input.office) await showInOffice(code, true);
    return { code, host };
  }
  throw new Error('레크레이션을 열지 못했어요. 다시 눌러 주세요.');
}

export async function showInOffice(code: string, on: boolean) { await put(OFFICE, JSON.stringify(on ? { code, until: Date.now() + OFFICE_MS } : { code: '', until: 0 })); }
let officeMemo = { at: 0, code: null as string | null };
/** 오피스에 띄운 판의 코드. 끝난 판이면 없는 것으로 본다 */
export async function officePlay(fresh = false): Promise<string | null> {
  if (!fresh && Date.now() - officeMemo.at < 2000) return officeMemo.code;
  const raw = await kv().get(OFFICE), v = raw ? (JSON.parse(raw) as { code: string; until: number }) : null;
  let code = v?.code && v.until > Date.now() ? v.code : null;
  if (code && !(await peek(code))) code = null;
  officeMemo = { at: Date.now(), code };
  return code;
}

function isHost(s: { host: string[] }, token: string): boolean {
  const a = Buffer.from(hash(token));
  return s.host.some((h) => { const b = Buffer.from(h); return a.length === b.length && timingSafeEqual(a, b); });
}
/** 이 차시에서 지금 열려 있는 판 */
export async function dayPlay(dayId: string): Promise<string | null> {
  const raw = await kv().get(`playday:${dayId}`), code = raw ? (JSON.parse(raw) as string) : '';
  const s = code ? (await load(code))?.state : null;
  return s && s.step.at !== 'done' && Date.now() - s.at < DAY ? code : null;
}
/** 강사 본인이 연 판이면 진행 열쇠를 하나 더 준다(큰 화면, 오피스 대표 자리, 새로고침) */
export async function renewHost(code: string, owner: string, dayId?: string): Promise<string | null> {
  for (let i = 0; i < 4; i++) {
    const got = await load(code);
    if (!got || got.state.owner !== owner || (dayId && got.state.dayId !== dayId)) return null;
    const host = randomBytes(24).toString('base64url');
    if (await kv().compareAndSet(key(code), got.raw, JSON.stringify({ ...got.state, host: [...got.state.host, hash(host)].slice(-4) }))) { memo.delete(code); return host; }
  }
  return null;
}

export const playerId = (code: string, secret: string) => hash(`${code}:${secret}`).slice(0, 16);

function view(s: Stored): PlayView {
  const step = s.step, it = 'item' in step ? s.plan.items[step.item] : null, r = 'round' in step ? step.round : -1;
  return {
    code: s.code, rev: s.rev, now: Date.now(), course: s.course, teams: s.teams, size: s.plan.size ?? TEAM_SIZE, active: s.seen, step,
    item: it && 'item' in step ? { no: step.item + 1, total: s.plan.items.length, kind: it.kind, title: it.title, rounds: roundsOf(it), seconds: it.seconds } : null,
    // 3초를 세는 동안에는 문제를 보내지 않는다(먼저 읽는 사람이 없게)
    round: it && r >= 0 ? { no: r + 1, x: multOf(it, r), ...(step.at === 'ask' && Date.now() < s.startsAt - 300 ? { q: '' } : it.kind === 'quiz' ? { q: it.questions[r].q, c: it.questions[r].c } : { q: it.topics[r].t }) } : null,
    startsAt: s.startsAt, endsAt: s.endsAt, scores: s.scores, before: s.before, result: step.at === 'result' ? s.result : null, guide: step.at === 'guide' ? s.plan.guide : null,
  };
}
interface Invite { to: string; team: number; by: string }
interface Crowd { players: Player[]; invites: Invite[] }
// 명단과 초대도 40명이 되풀이해 물으므로 잠깐 기억한다
const crowds = new Map<string, { at: number; list: Promise<Crowd> }>();
function crowd(code: string, fresh = false): Promise<Crowd> {
  const had = crowds.get(code);
  if (!fresh && had && Date.now() - had.at < 900) return had.list;
  const list = Promise.all([readAll<Player>(`playp:${code}:`), readAll<Invite>(`playi:${code}:`)]).then(([players, invites]) => ({ players, invites }));
  list.catch(() => crowds.delete(code));
  crowds.set(code, { at: Date.now(), list });
  if (crowds.size > 50) crowds.delete(crowds.keys().next().value!);
  return list;
}
const readPlayer = async (code: string, pid: string): Promise<Player | null> => { const raw = await kv().get(`playp:${code}:${pid}`); return raw ? (JSON.parse(raw) as Player) : null; };
export async function studentView(code: string, secret?: string): Promise<PlayView | null> {
  const s = await peek(code);
  if (!s || !secret) return s ? view(s) : null;
  const pid = playerId(code, secret), me = s.step.at === 'done' ? null : await readPlayer(code, pid);
  if (!me) return { ...view(s), me: null };
  // 문제를 푸는 동안에는 명단을 보내지 않는다(팀이 없는 사람은 그때도 초대를 받을 수 있게 보낸다)
  const all = s.step.at === 'ask' && me.team >= 0 ? { players: [], invites: [] } : await crowd(code);
  const others = all.players.filter((p) => p.pid !== pid).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  return { ...view(s), me: {
    pid, name: me.name, team: me.team, made: [...new Set(others.map((p) => p.team).filter((t) => t >= 0))],
    invites: me.team < 0 ? all.invites.filter((i) => i.to === pid).map(({ team, by }) => ({ team, by })) : [],
    mates: me.team < 0 ? [] : others.filter((p) => p.team === me.team).map((p) => p.name),
    free: me.team < 0 ? [] : others.filter((p) => p.team < 0).map((p) => ({ pid: p.pid, name: p.name, invited: all.invites.some((i) => i.to === p.pid && i.team === me.team) })),
  } };
}
export async function hostView(code: string, token: string): Promise<PlayView | null> {
  const s = (await load(code))?.state;
  if (!s || !isHost(s, token)) return null;
  const [players, answers, office] = await Promise.all([readAll<Player>(`playp:${code}:`), s.step.at === 'ask' ? readAll<Answer>(roundKey(s)) : [], officePlay(true)]);
  const sent: Record<string, number> = {};
  for (const a of answers) sent[a.team] = (sent[a.team] ?? 0) + 1;
  return { ...view(s), host: { players: players.sort((a, b) => a.team - b.team || a.name.localeCompare(b.name, 'ko')), sent, office: office === code } };
}

export type Done = { ok: true } | { ok: false; message: string; status?: number };
const no = (message: string, status = 400): Done => ({ ok: false, message, status });

export async function joinPlay(code: string, secret: string, name: unknown): Promise<Done> {
  const s = await peek(code);
  if (!s || s.step.at === 'done') return no('끝났거나 없는 레크레이션이에요.', 404);
  const n = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 12) : '';
  if (!n || hasBadWord(n)) return no('이름을 다시 적어 주세요.');
  const pid = playerId(code, secret), was = await readPlayer(code, pid);
  if (!was && (await kv().keys(`playp:${code}:`)).length >= 200) return no('자리가 모두 찼어요.');
  const ok = await put(`playp:${code}:${pid}`, JSON.stringify({ pid, name: n, team: was?.team ?? -1 } satisfies Player));
  crowds.delete(code);
  return ok ? { ok: true } : no('들어가지 못했어요. 다시 눌러 주세요.');
}

/** 팀 만들기, 초대, 참가, 거절, 나가기 (2027-01-03 사용자 「팀초대를 해서 참가하게」) */
export async function teamPlay(code: string, secret: string, c: { do?: unknown; team?: unknown; pid?: unknown }): Promise<Done> {
  const s = await peek(code);
  if (!s || s.step.at === 'done') return no('끝났거나 없는 레크레이션이에요.', 404);
  const pid = playerId(code, secret), me = await readPlayer(code, pid), mine = `playp:${code}:${pid}`;
  if (!me) return no('먼저 이름을 적고 들어와 주세요.', 401);
  const team = Number.isInteger(c.team) && (c.team as number) >= 0 && (c.team as number) < s.teams.length ? (c.team as number) : -1;
  const enter = async (t: number): Promise<Done> => { const ok = await put(mine, JSON.stringify({ ...me, team: t })); if (ok) await wipe(`playi:${code}:${pid}:`); return ok ? { ok: true } : no('다시 눌러 주세요.'); };
  try {
    if (c.do === 'leave') return s.step.at === 'lobby' ? await enter(-1) : no('게임 중에는 나갈 수 없어요. 강사에게 말해 주세요.');
    if (c.do === 'invite') {
      const to = typeof c.pid === 'string' && /^[a-f0-9]{16}$/.test(c.pid) ? await readPlayer(code, c.pid) : null;
      if (me.team < 0) return no('먼저 팀에 들어가 주세요.');
      if (!to) return no('그 사람을 찾지 못했어요.', 404);
      if (to.team >= 0) return no(to.team === me.team ? '이미 우리 팀이에요.' : `${to.name}님은 벌써 다른 팀에 들어갔어요.`, 409);
      return (await put(`playi:${code}:${to.pid}:${me.team}`, JSON.stringify({ to: to.pid, team: me.team, by: me.name } satisfies Invite))) ? { ok: true } : no('다시 눌러 주세요.');
    }
    if (team < 0) return no('팀을 골라 주세요.');
    if (c.do === 'decline') { await kv().del([`playi:${code}:${pid}:${team}`]); return { ok: true }; }
    if (me.team >= 0) return no('이미 팀이 있어요.', 409);
    if (c.do === 'accept') return (await kv().get(`playi:${code}:${pid}:${team}`)) ? await enter(team) : no('초대가 사라졌어요. 다시 초대해 달라고 해 주세요.', 409);
    if (c.do === 'make') {
      // 두 사람이 같은 순간에 같은 팀을 만들어도 한 명만 된다
      const k = `playt:${code}:${team}`, had = await kv().get(k), taken = (await crowd(code, true)).players.some((p) => p.team === team);
      if (taken || !(await kv().compareAndSet(k, had, JSON.stringify({ pid, at: Date.now() })))) return no(`${s.teams[team]}은 벌써 만들어졌어요. 팀원에게 초대해 달라고 해 주세요.`, 409);
      return await enter(team);
    }
    return no('할 수 없는 일이에요.');
  } finally { crowds.delete(code); }
}

export async function answerPlay(code: string, secret: string, round: unknown, body: { choice?: unknown; words?: unknown }): Promise<Done> {
  const now = Date.now(), s = await peek(code);
  if (!s || s.step.at !== 'ask' || round !== `${s.step.item}-${s.step.round}`) return no('이 문제는 이미 끝났어요.', 409);
  if (now < s.startsAt - 300 || now > s.endsAt + GRACE_MS) return no('시간이 지났어요.', 409);
  const pid = playerId(code, secret), me = await kv().get(`playp:${code}:${pid}`);
  const team = me ? (JSON.parse(me) as Player).team : -1;
  if (team < 0) return no('먼저 팀에 들어가 주세요.', 401);
  const it = s.plan.items[s.step.item];
  let a: Answer;
  if (it.kind === 'quiz') {
    if (!Number.isInteger(body.choice) || (body.choice as number) < 0 || (body.choice as number) > 3) return no('보기를 골라 주세요.');
    a = { pid, team, at: now, choice: body.choice as number };
  } else {
    const words = cleanWords(body.words);
    if (!words.length) return no('단어를 하나 이상 적어 주세요.');
    a = { pid, team, at: now, words };
  }
  // 처음 낸 답만 센다
  return (await kv().compareAndSet(`${roundKey(s)}${pid}`, null, JSON.stringify(a))) ? { ok: true } : { ok: true };
}

export type HostCommand = { do: 'next' | 'again'; rev: number } | { do: 'end' } | { do: 'move'; pid: string; team: number } | { do: 'out'; pid: string } | { do: 'name'; team: number; name: string } | { do: 'office'; on: boolean };
export async function hostCommand(code: string, token: string, c: HostCommand): Promise<Done> {
  for (let i = 0; i < 5; i++) {
    const got = await load(code);
    if (!got) return no('레크레이션을 찾지 못했어요.', 404);
    const s = got.state;
    if (!isHost(s, token)) return no('이 레크레이션을 연 강사만 할 수 있어요. 차시 화면에서 다시 열어 주세요.', 403);
    if (c.do === 'office') { await showInOffice(code, c.on === true); officeMemo.at = 0; return { ok: true }; }
    if (c.do === 'move' || c.do === 'out') {
      if (!/^[a-f0-9]{16}$/.test(c.pid)) return no('그 학생을 찾지 못했어요.');
      const k = `playp:${code}:${c.pid}`, raw = await kv().get(k);
      if (!raw) return no('그 학생을 찾지 못했어요.', 404);
      if (c.do === 'out') { await kv().del([k]); await wipe(`playi:${code}:${c.pid}:`); crowds.delete(code); return { ok: true }; }
      if (!Number.isInteger(c.team) || c.team < 0 || c.team >= s.teams.length) return no('팀을 골라 주세요.');
      return (await put(k, JSON.stringify({ ...(JSON.parse(raw) as Player), team: c.team }))) ? (await wipe(`playi:${code}:${c.pid}:`), crowds.delete(code), { ok: true }) : no('옮기지 못했어요.');
    }
    const next: Stored = { ...s, rev: s.rev + 1 };
    if (c.do === 'name') {
      const name = typeof c.name === 'string' ? c.name.replace(/\s+/g, ' ').trim().slice(0, 12) : '';
      if (!name || hasBadWord(name) || !Number.isInteger(c.team) || !s.teams[c.team]) return no('팀 이름을 다시 적어 주세요.');
      next.teams = s.teams.map((t, n) => (n === c.team ? name : t));
    } else if (c.do === 'end') next.step = { at: 'done' };
    else if (c.do === 'again' || c.do === 'next') {
      // 버튼을 두 번 누르거나 두 화면에서 같이 눌러도 한 칸만 넘어간다
      if (c.rev !== s.rev) return { ok: true };
      if (c.do === 'again') {
        if (s.step.at !== 'ask') return no('지금은 다시 시작할 수 없어요.');
        await wipe(roundKey(s));
      } else next.step = nextStep(s.plan, s.step);
      const st = next.step;
      if (st.at === 'ask') { next.startsAt = Date.now() + READY_MS; next.endsAt = next.startsAt + s.plan.items[st.item].seconds * 1000; next.before = s.scores; next.result = null; }
      if (c.do === 'next' && st.at === 'result' && s.step.at === 'ask') {
        const it = s.plan.items[st.item], answers = await readAll<Answer>(roundKey(s));
        next.result = it.kind === 'quiz' ? scoreQuiz(it.questions[st.round], answers) : scoreTelepathy(multOf(it, st.round), answers, hasBadWord, shortTeams(await readAll<Player>(`playp:${code}:`), s.plan.size ?? TEAM_SIZE));
        next.before = s.scores;
        next.scores = { ...s.scores };
        for (const r of next.result.rows) next.scores[r.team] = (next.scores[r.team] ?? 0) + r.gained;
      }
    } else return no('할 수 없는 일이에요.');
    if (next.step.at !== 'lobby') next.seen = [...new Set([...s.seen, ...(await readAll<Player>(`playp:${code}:`)).map((p) => p.team).filter((t) => t >= 0)])].sort((a, b) => a - b);
    if (!(await kv().compareAndSet(key(code), got.raw, JSON.stringify(next)))) continue;
    memo.delete(code);
    if (next.step.at === 'done') {
      await wipePeople(code);
      // 오피스에는 최종 순위를 볼 만큼만 남긴다
      if ((await officePlay(true)) === code) { await put(OFFICE, JSON.stringify({ code, until: Date.now() + AFTER_MS })); officeMemo.at = 0; }
    }
    return { ok: true };
  }
  return no('동시에 바뀌었어요. 다시 눌러 주세요.', 409);
}
