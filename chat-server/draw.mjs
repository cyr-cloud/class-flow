// 그림으로 말해요(GAME-253, 2026-12-22 사용자 「그림으로 말해요 게임 개발해보자, 숨바꼭질처럼 게임으로 넣어주고, 대신 어느 존에서든 가능하게 해줘」).
// 마을 방 하나에 한 판. 어느 존에서든 열고 참가한다(그림판은 화면 가운데 창이라 자리를 옮기지 않는다).
// 모집 → (제시어 고르기 → 그리기 → 정답 공개) × 10문제(사용자 「한명씩 돌아가면서 그리되 문제 수는 10개 정도」) → 순위 → 꼴등 얼굴 낙서.
// 제시어는 DB에만 있다: 그리는 사람이 사이트에서 두 개를 받아(사이트 서명) 하나를 골라 보내면 이 서버가 서명을 확인하고 정답으로 쓴다.
// 1~3등은 서명한 표를 받아 사이트에서 발자국을 받는다. 꼴등은 참가한 사람들이 얼굴에 낙서해 6시간 동안 그대로 다닌다(사용자 「꼴등은 참가한 사람들이 얼굴 꾸며주기 하자, 얼굴에 낙서한채로 6시간돌아다니기」).
import { randomUUID } from 'node:crypto';

export const DRAW = {
  GATHER: 30000, // 모집
  PICK: 20000, // 그리는 사람이 제시어 고르기
  ROUND: 70000, // 그리기
  HINT_AT: 35000, // 이만큼 지나면 초성을 보여 준다
  REVEAL: 5000, // 정답 공개
  HIT: 100, // 맞힌 사람 점수
  FAST: 30000, // 이 안에 맞히면
  FAST_BONUS: 50, // 더 받는 점수
  DRAWER: 50, // 맞히게 그린 사람 점수
  AWAY: 15000, // 그리는 사람이 이만큼 안 돌아오면 다음 사람으로
  LONE: 30000, // 남은 사람이 한 명뿐인 채로 이만큼 지나면 끝낸다
  PASS: 2, // 한 차례에 단어를 바꿀 수 있는 횟수
  ROUNDS: 10,
  MIN: 3,
  MAX: 8,
  DOODLE: 40000, // 꼴등 얼굴 낙서
  DOODLE_HOURS: 6,
  COOL: 30000,
  STROKES: 600, // 한 그림에 남기는 선 수
  POINTS: 400, // 선 하나의 점 수
  DOODLE_STROKES: 300,
  STICKER_KINDS: 19, // components/space/DoodleStickers.tsx의 스티커 수
  STICKER_MIN: 60, // 스티커 크기(그림판 1000 칸 가운데)
  STICKER_MAX: 800,
  STICKERS: 40, // 한 얼굴에 붙이는 스티커 수
};

const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
/** 초성 힌트: 사과 → ㅅㄱ. 영어와 숫자는 이어진 것마다 첫 글자만: MCP → M○○(통째로 보여 주면 정답이 된다) */
export const initials = (word) => [...String(word)].map((ch, i, all) => { const n = ch.charCodeAt(0) - 0xac00; if (n >= 0 && n < 11172) return CHO[Math.floor(n / 588)]; return /[a-z0-9]/i.test(ch) && i > 0 && /[a-z0-9]/i.test(all[i - 1]) ? '○' : ch; }).join('');
/** 제시어와 함께 온 다른 정답(영어 단어의 한글 읽기, 한글 단어의 영어)과 뜻. 이상하면 null */
const extras = (also, mean) => (also === undefined || Array.isArray(also) && also.length <= 8 && also.every((x) => typeof x === 'string' && x && x.length <= 20)) && (mean === undefined || typeof mean === 'string' && mean.length <= 60) ? { also: also ?? [], mean: mean ?? '' } : null;

/** 맞히기 비교: 띄어쓰기 · 대소문자 · 끝의 문장부호를 무시한다 */
export const normWord = (s) => String(s ?? '').toLowerCase().replace(/[\s.,!?~·'"]/g, '');

/** 스티커 크기 · 기울기: 이상한 값은 버린다 */
const sticker = (s) => ({ ...(Number.isFinite(s.s) ? { s: Math.round(Math.max(DRAW.STICKER_MIN, Math.min(DRAW.STICKER_MAX, s.s))) } : {}), ...(Number.isFinite(s.r) ? { r: Math.round(((s.r % 360) + 540) % 360) - 180 } : {}) });
/** 선 하나: { p: [x0,y0,x1,y1,…] 0~1000 정수, c: 색 번호 0~9, w: 굵기 번호 0~3, i: 지우개가 쓰는 이름 }. 스티커는 { p: [x,y], k: 스티커 번호, w: 크기 } */
export function cleanStroke(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.p)) return null;
  const p = s.p.slice(0, DRAW.POINTS * 2).map((v) => Math.max(0, Math.min(1000, Math.round(Number(v)))));
  if (p.length < 2 || p.length % 2 || p.some((v) => !Number.isFinite(v))) return null;
  const c = Number.isInteger(s.c) && s.c >= 0 && s.c <= 9 ? s.c : 0, w = Number.isInteger(s.w) && s.w >= 0 && s.w <= 3 ? s.w : 1;
  const id = typeof s.i === 'string' && /^[a-z0-9]{1,16}$/.test(s.i) ? { i: s.i } : {};
  if (s.k !== undefined) return Number.isInteger(s.k) && s.k >= 0 && s.k < DRAW.STICKER_KINDS ? { p: p.slice(0, 2), c: 0, w, k: s.k, ...id, ...sticker(s) } : null;
  return { p, c, w, ...id };
}

/** 고른 것들을 (dx, dy)만큼 옮긴다. 그림판 밖으로는 나가지 않게 줄인 이동량을 함께 돌려준다. components/space/Doodle.tsx의 shiftBy와 같다 */
export function shiftBy(list, ids, dx, dy) {
  const want = new Set(ids), hit = list.filter((l) => l.i && want.has(l.i));
  if (!hit.length) return null;
  const xs = hit.flatMap((l) => l.p.filter((_, i) => i % 2 === 0)), ys = hit.flatMap((l) => l.p.filter((_, i) => i % 2 === 1));
  const x = Math.round(Math.max(-Math.min(...xs), Math.min(1000 - Math.max(...xs), dx))), y = Math.round(Math.max(-Math.min(...ys), Math.min(1000 - Math.max(...ys), dy)));
  return { dx: x, dy: y, list: list.map((l) => (l.i && want.has(l.i) ? { ...l, p: l.p.map((v, i) => v + (i % 2 ? y : x)) } : l)) };
}

/** 지운 것을 있던 자리(바로 아래 그림의 이름 at, 맨 아래면 null)에 되돌린다. components/space/Doodle.tsx의 putBack와 같다 */
export function putBack(list, items) {
  const out = [...list];
  for (const { line, at } of items) {
    if (line.i && out.some((l) => l.i === line.i)) continue;
    const k = at === null ? 0 : out.findIndex((l) => l.i === at) + 1;
    out.splice(at !== null && !k ? out.length : k, 0, line);
  }
  return out;
}

/**
 * people(): 지금 이 방에 있는 사람 [{ pid, name }] (존 상관없음)
 * send(event, payload): 방 모두에게 · sendTo(pid, event, payload): 한 사람에게
 * pickTicket(pid, game, round): 그리는 사람이 사이트에서 제시어를 받을 표
 * wordOk(game, round, word, sig, also, mean): 사이트가 서명한 제시어(다른 정답과 뜻까지)인가
 * rewardTicket(pid, game, rank): 1~3등 발자국 표
 * doodled(pid, strokes, until, players): 꼴등 얼굴 낙서가 끝났다. players는 이 판을 시작한 사람들
 * badWord(text): 걸러야 할 말인가
 */
export function createDraw({ now = Date.now, random = Math.random, people, send, sendTo, pickTicket, wordOk, rewardTicket, doodled, badWord = () => false }) {
  let g = null, coolUntil = 0;
  const players = () => { const in_ = here(); return [...g.players.entries()].map(([pid, v]) => ({ pid, name: v.name, score: v.score, ...(in_.has(pid) ? {} : { away: true }) })); };
  const view = () => g && {
    id: g.id, phase: g.phase, left: Math.max(0, g.endsAt - now()), host: g.host, players: players(),
    round: g.turn + 1, rounds: DRAW.ROUNDS, drawer: g.drawer, passLeft: DRAW.PASS - (g.passes ?? 0),
    ...(g.phase === 'draw' ? { len: [...g.word].length, ...(/[가-힣]/.test(g.word) ? {} : { en: true }), hint: now() - g.startedAt >= DRAW.HINT_AT ? initials(g.word) : null, guessed: [...g.guessed] } : {}),
    ...(g.phase === 'reveal' ? { word: g.word, ...(g.also?.length ? { also: g.also[0] } : {}), ...(g.mean ? { mean: g.mean } : {}), guessed: [...g.guessed], fast: !!g.fast } : {}),
    ...(g.phase === 'doodle' ? { loser: g.loser } : {}),
  };
  const tell = () => send('draw', view());
  /** 이 사람이 지금 고칠 수 있는 그림 */
  const editing = (pid) => (g.phase === 'draw' && pid === g.drawer ? 'strokes' : g.phase === 'doodle' && g.players.has(pid) && pid !== g.loser ? 'doodle' : null);
  /** 지운 것을 되돌릴 수 있게 들고 있는다(오래된 것부터 버린다) */
  const keep = (list, gone) => { const n = ++g.wipes; list.forEach((line, k) => { if (line.i && gone.has(line.i)) { g.bin.delete(line.i); g.bin.set(line.i, { line, at: list[k - 1]?.i ?? null, n, k }); } }); for (const i of g.bin.keys()) { if (g.bin.size <= DRAW.STROKES * 2) break; g.bin.delete(i); } };
  const here = () => new Set(people().map((p) => p.pid));
  function stop() { g = null; coolUntil = now() + DRAW.COOL; send('draw', null); }
  function nextDrawer() {
    const in_ = here();
    for (let k = 0; k < g.order.length; k++) {
      const pid = g.order[(g.turn + k) % g.order.length];
      if (g.players.has(pid) && in_.has(pid)) return pid;
    }
    return null;
  }
  function startPick(again = false) {
    if (!again) g.passes = 0;
    if (g.turn >= DRAW.ROUNDS) return finish();
    // 패스는 그리는 사람을 그대로 둔다. 다시 뽑으면 앞 순서에서 나갔다 돌아온 사람에게 차례가 넘어간다(2026-12-30 사용자 「왜 그림퀴즈 패스 누르면 다음사람으로 가?」)
    const pid = again ? g.drawer : nextDrawer();
    if (!pid || g.players.size < 2) return finish();
    Object.assign(g, { phase: 'pick', drawer: pid, word: null, guessed: new Set(), strokes: [], bin: new Map(), wipes: 0, endsAt: now() + DRAW.PICK });
    tell();
    sendTo(pid, 'draw:pick', { game: g.id, round: g.turn + 1, ticket: pickTicket(pid, g.id, g.turn + 1) });
  }
  function startDraw(word, { also, mean }) {
    Object.assign(g, { phase: 'draw', word, also, mean, startedAt: now(), endsAt: now() + DRAW.ROUND, hinted: false, fast: false });
    tell();
  }
  function reveal() {
    g.phase = 'reveal';
    g.endsAt = now() + DRAW.REVEAL;
    tell();
  }
  function finish() {
    const list = players().sort((a, b) => b.score - a.score);
    const ranks = list.map((p, i) => ({ ...p, rank: i > 0 && p.score === list[i - 1].score ? null : i + 1 }));
    for (let i = 0; i < ranks.length; i++) if (ranks[i].rank === null) ranks[i].rank = ranks[i - 1].rank;
    send('draw:end', { game: g.id, ranks });
    if (g.played >= 1) for (const r of ranks) if (r.rank <= 3 && r.score > 0) sendTo(r.pid, 'draw:reward', { game: g.id, rank: r.rank, ticket: rewardTicket(r.pid, g.id, r.rank) });
    // 꼴등: 점수가 가장 낮은 사람(같으면 늦게 들어온 사람). 3명 이상이 끝까지 남았을 때만
    const inNow = here();
    const last = [...ranks].reverse().find((r) => inNow.has(r.pid));
    if (g.played >= 3 && ranks.length >= DRAW.MIN && last) {
      Object.assign(g, { phase: 'doodle', loser: last.pid, drawer: null, doodle: [], bin: new Map(), wipes: 0, endsAt: now() + DRAW.DOODLE });
      return tell();
    }
    stop();
  }
  function endDoodle() {
    // 또 꼴등을 하면 전 낙서는 지우고 새 낙서로 덮는다(2026-12-22 사용자 「그전에 낙서한거 없어지고 새로운 낙서로 덮어씌우기」). 아무도 안 그렸으면 그냥 지워진다
    doodled(g.loser, g.doodle, now() + DRAW.DOODLE_HOURS * 3600 * 1000, g.order);
    send('draw:doodled', { pid: g.loser, n: g.doodle.length });
    stop();
  }
  return {
    view,
    has: (pid) => !!g?.players.has(pid),
    strokes: () => (g && (g.phase === 'draw' || g.phase === 'reveal') ? g.strokes : g?.phase === 'doodle' ? g.doodle : []),
    open(p) {
      const t = now();
      if (g) return { ok: false, error: '이미 그림으로 말해요가 열려 있어요.' };
      if (t < coolUntil) return { ok: false, error: `조금 뒤에 다시 열 수 있어요. (${Math.ceil((coolUntil - t) / 1000)}초)` };
      g = { id: randomUUID(), phase: 'gather', endsAt: t + DRAW.GATHER, host: p.pid, players: new Map([[p.pid, { name: p.name, score: 0 }]]), order: [], turn: 0, played: 0, drawer: null, word: null, guessed: new Set(), strokes: [], doodle: [] };
      tell();
      return { ok: true };
    },
    join(p) {
      if (!g || g.phase !== 'gather') return { ok: false, error: '지금은 참가할 수 없어요. 다음 판을 기다려 주세요.' };
      if (g.players.has(p.pid)) return { ok: true };
      if (g.players.size >= DRAW.MAX) return { ok: false, error: `한 판에 ${DRAW.MAX}명까지 할 수 있어요.` };
      g.players.set(p.pid, { name: p.name, score: 0 });
      tell();
      return { ok: true };
    },
    leave(pid) {
      if (!g || !g.players.has(pid)) return { ok: true };
      if (g.phase !== 'gather') return { ok: false, error: '게임이 시작된 뒤에는 나갈 수 없어요. 창을 닫아도 판은 계속돼요.' };
      this.drop(pid);
      return { ok: true };
    },
    /** 접속이 끊겼다가 돌아온 사람에게 하던 것을 다시 준다(그리는 사람의 제시어) */
    resume(pid) {
      if (!g || !g.players.has(pid)) return;
      tell();
      const mine = pid === g.drawer && g.phase === 'draw';
      sendTo(pid, 'draw:resume', mine ? { word: g.word, mean: g.mean } : {});
      if (pid === g.drawer && g.phase === 'pick') sendTo(pid, 'draw:pick', { game: g.id, round: g.turn + 1, ticket: pickTicket(pid, g.id, g.turn + 1) });
    },
    /** 접속이 끊겼다. 판이 끝날 때까지 점수와 자리를 남겨 둔다(2026-12-30 사용자 「중간에 나가져도 다시 참여할수있게 해줘」) */
    away(pid) { if (g?.players.has(pid)) tell(); },
    /** 판에서 뺀다 */
    drop(pid) {
      if (!g || !g.players.has(pid)) return;
      if (g.phase === 'gather') {
        g.players.delete(pid);
        if (!g.players.size) { g = null; send('draw', null); return; }
        if (g.host === pid) g.host = g.players.keys().next().value;
        return tell();
      }
      g.players.delete(pid);
      if (g.phase === 'doodle') { if (pid === g.loser) return stop(); return tell(); }
      if (g.players.size < 2) return finish();
      if (pid === g.drawer && (g.phase === 'pick' || g.phase === 'draw')) { g.turn++; return startPick(); }
      tell();
    },
    /** 그리는 사람이 고른 제시어(사이트 서명) */
    choose(pid, word, sig, also, mean) {
      if (!g || g.phase !== 'pick' || pid !== g.drawer) return { ok: false, error: '지금은 고를 수 없어요.' };
      const x = extras(also, mean);
      if (typeof word !== 'string' || !word || word.length > 12 || !x || !wordOk(g.id, g.turn + 1, word, sig, x.also, x.mean)) return { ok: false, error: '제시어를 확인하지 못했어요.' };
      startDraw(word, x);
      return { ok: true };
    },
    /** 모르는 단어면 새 단어 두 개를 받는다. 고를 때도, 그리는 중에도(2026-12-29 사용자 「해당 단어를 모르는 경우 패스」). 문제 수는 줄지 않는다 */
    pass(pid) {
      if (!g || pid !== g.drawer || g.phase !== 'pick' && g.phase !== 'draw') return { ok: false, error: '지금은 패스할 수 없어요.' };
      if (g.passes >= DRAW.PASS) return { ok: false, error: `패스는 한 차례에 ${DRAW.PASS}번까지예요.` };
      g.passes++;
      send('draw:passed', { pid, name: g.players.get(pid)?.name ?? '' });
      startPick(true);
      return { ok: true };
    },
    /** 그리는 사람의 선 하나. 돌려준 값을 방에 흘린다 */
    stroke(pid, s) {
      if (!g) return null;
      const line = cleanStroke(s);
      if (!line) return null;
      if (g.phase === 'draw' && pid === g.drawer && line.k === undefined) { if (g.strokes.length >= DRAW.STROKES) return null; g.strokes.push(line); return line; }
      if (g.phase === 'doodle' && g.players.has(pid) && pid !== g.loser) { if (g.doodle.length >= DRAW.DOODLE_STROKES || line.k !== undefined && g.doodle.filter((x) => x.k !== undefined).length >= DRAW.STICKERS) return null; g.doodle.push(line); return line; }
      return null;
    },
    /** 끌어서 옮기기(2026-12-29 사용자 「그린다음 이동도 가능하게 드래그해서」) */
    move(pid, ids, dx, dy) {
      if (!g || !Array.isArray(ids) || !Number.isFinite(dx) || !Number.isFinite(dy)) return null;
      const key = editing(pid);
      if (!key) return null;
      const clean = ids.slice(0, DRAW.STROKES).filter((x) => typeof x === 'string'), r = shiftBy(g[key], clean, dx, dy);
      if (!r || !r.dx && !r.dy) return null;
      g[key] = r.list;
      return { ids: clean, dx: r.dx, dy: r.dy };
    },
    /** 붙인 스티커의 크기 · 기울기 바꾸기(2026-12-29 사용자 「스티커 크기도 조절가능하게 꾸미기처럼」) */
    edit(pid, m) {
      if (!g || !m || typeof m.i !== 'string') return null;
      const key = editing(pid), at = key ? g[key].findIndex((l) => l.i === m.i && l.k !== undefined) : -1;
      if (at < 0) return null;
      const v = sticker(m);
      if (!Object.keys(v).length) return null;
      g[key][at] = { ...g[key][at], ...v };
      return { i: m.i, ...v };
    },
    /** 지우개(2026-12-29 사용자 「얼굴 낙서하는거 지우개도」). 지운 이름만 돌려준다 */
    erase(pid, ids) {
      if (!g || !Array.isArray(ids)) return [];
      const key = editing(pid);
      if (!key) return [];
      const want = new Set(ids.slice(0, DRAW.STROKES).filter((x) => typeof x === 'string')), gone = g[key].filter((l) => l.i && want.has(l.i)).map((l) => l.i);
      if (gone.length) keep(g[key], want);
      if (gone.length) g[key] = g[key].filter((l) => !l.i || !want.has(l.i));
      return gone;
    },
    /** 이전 · 다음 버튼으로 되살리기(2026-12-29 사용자 「이전/다음 버튼도 있음 좋을거같대」). 지운 것은 이 서버가 들고 있어 이름만 받는다. 방에 흘릴 [{ line, at }]를 돌려준다 */
    restore(pid, ids) {
      const key = g && Array.isArray(ids) ? editing(pid) : null;
      if (!key) return [];
      const max = key === 'strokes' ? DRAW.STROKES : DRAW.DOODLE_STROKES, want = new Set(ids.slice(0, max).filter((x) => typeof x === 'string')), have = new Set(g[key].map((l) => l.i));
      let stickers = g[key].filter((l) => l.k !== undefined).length;
      const ok = [];
      // 나중에 지운 묶음부터 되돌려야 원래 순서가 된다
      for (const [i, b] of [...g.bin].filter(([i]) => want.has(i)).sort((a, b) => b[1].n - a[1].n || a[1].k - b[1].k)) {
        if (have.has(i) || g[key].length + ok.length >= max || b.line.k !== undefined && ++stickers > DRAW.STICKERS) continue;
        ok.push({ line: b.line, at: b.at });
      }
      for (const { line } of ok) g.bin.delete(line.i);
      if (ok.length) g[key] = putBack(g[key], ok);
      return ok;
    },
    clear(pid) {
      if (!g || g.phase !== 'draw' || pid !== g.drawer) return false;
      keep(g.strokes, new Set(g.strokes.map((l) => l.i)));
      g.strokes = [];
      return true;
    },
    /** 맞히기. 맞으면 { right: true }, 틀리면 채팅으로 흘릴 글 */
    guess(pid, text) {
      if (!g || g.phase !== 'draw' || !g.players.has(pid) || pid === g.drawer || g.guessed.has(pid)) return { ok: false };
      const t = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 20);
      if (!t) return { ok: false };
      const answers = [g.word, ...g.also].map(normWord), nt = normWord(t);
      if (nt && answers.includes(nt)) {
        g.guessed.add(pid);
        g.fast = now() - g.startedAt < DRAW.FAST; // 빨리 맞히면 점수를 더 준다(2026-12-29 사용자 「30초 이전에 맞추면 점수 더」)
        g.players.get(pid).score += DRAW.HIT + (g.fast ? DRAW.FAST_BONUS : 0);
        const d = g.players.get(g.drawer);
        if (d) d.score += DRAW.DRAWER;
        send('draw:hit', { pid, name: g.players.get(pid).name, fast: g.fast });
        sendTo(pid, 'draw:right', { word: g.word });
        // 한 명이 맞히면 그 문제는 바로 끝난다(2026-12-29 사용자 「한명만 맞춰도 끝나야지 왜 다맞출때까지 진행해?」)
        g.played++;
        reveal();
        return { ok: true, right: true };
      }
      if (badWord(t)) return { ok: false, error: '고운 말로 맞혀 주세요.' };
      // 정답과 많이 겹치는 글은 다른 사람에게 흘리지 않는다(정답이 새지 않게)
      const close = answers.some((nw) => nw.length >= 2 && (nt.includes(nw.slice(0, -1)) || nw.includes(nt) && nt.length >= nw.length - 1));
      return { ok: true, right: false, text: t, close };
    },
    tick(t = now()) {
      if (g && g.phase !== 'gather') {
        const in_ = here(), n = [...g.players.keys()].filter((pid) => in_.has(pid)).length;
        g.lone = n < 2 ? g.lone ?? t : null;
        if (g.lone !== null && t - g.lone >= DRAW.LONE) return g.phase === 'doodle' ? endDoodle() : finish();
        g.gone = (g.phase === 'pick' || g.phase === 'draw') && !in_.has(g.drawer) ? g.gone ?? t : null;
        if (g.gone !== null && t - g.gone >= DRAW.AWAY) { g.gone = null; g.turn++; return startPick(); }
      }
      if (!g || t < g.endsAt) {
        if (g?.phase === 'draw' && !g.hinted && t - g.startedAt >= DRAW.HINT_AT) { g.hinted = true; tell(); }
        return;
      }
      if (g.phase === 'gather') {
        const in_ = here();
        for (const pid of [...g.players.keys()]) if (!in_.has(pid)) g.players.delete(pid);
        if (g.players.size < DRAW.MIN) { send('draw:end', { game: g.id, ranks: [], why: 'few' }); return stop(); }
        const pids = [...g.players.keys()];
        for (let i = pids.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [pids[i], pids[j]] = [pids[j], pids[i]]; }
        g.order = pids;
        return startPick();
      }
      if (g.phase === 'pick') { g.turn++; return startPick(); } // 못 고르면 다음 사람
      if (g.phase === 'draw') { if (g.guessed.size) g.played++; else g.played += 0.5; return reveal(); }
      if (g.phase === 'reveal') { g.turn++; return startPick(); }
      if (g.phase === 'doodle') return endDoodle();
    },
  };
}
