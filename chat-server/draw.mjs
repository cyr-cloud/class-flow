// 그림으로 말해요(GAME-253, 2026-12-22 사용자 「그림으로 말해요 게임 개발해보자, 숨바꼭질처럼 게임으로 넣어주고, 대신 어느 존에서든 가능하게 해줘」).
// 마을 방 하나에 한 판. 어느 존에서든 열고 참가한다(그림판은 화면 가운데 창이라 자리를 옮기지 않는다).
// 모집 → (제시어 고르기 → 그리기 → 정답 공개) × 10문제(사용자 「한명씩 돌아가면서 그리되 문제 수는 10개 정도」) → 순위 → 꼴등 얼굴 낙서.
// 제시어는 DB에만 있다: 그리는 사람이 사이트에서 두 개를 받아(사이트 서명) 하나를 골라 보내면 이 서버가 서명을 확인하고 정답으로 쓴다.
// 1~3등은 서명한 표를 받아 사이트에서 발자국을 받는다. 꼴등은 참가한 사람들이 얼굴에 낙서해 6시간 동안 그대로 다닌다(사용자 「꼴등은 참가한 사람들이 얼굴 꾸며주기 하자, 얼굴에 낙서한채로 6시간돌아다니기」).
import { randomUUID } from 'node:crypto';

export const DRAW = {
  GATHER: 30000, // 모집
  PICK: 12000, // 그리는 사람이 제시어 고르기
  ROUND: 70000, // 그리기
  HINT_AT: 35000, // 이만큼 지나면 첫 글자를 보여 준다
  REVEAL: 5000, // 정답 공개
  ROUNDS: 10,
  MIN: 3,
  MAX: 8,
  DOODLE: 40000, // 꼴등 얼굴 낙서
  DOODLE_HOURS: 6,
  COOL: 30000,
  STROKES: 600, // 한 그림에 남기는 선 수
  POINTS: 400, // 선 하나의 점 수
  DOODLE_STROKES: 300,
};

/** 맞히기 비교: 띄어쓰기 · 대소문자 · 끝의 문장부호를 무시한다 */
export const normWord = (s) => String(s ?? '').toLowerCase().replace(/[\s.,!?~·'"]/g, '');

/** 선 하나: { p: [x0,y0,x1,y1,…] 0~1000 정수, c: 색 번호 0~9, w: 굵기 번호 0~3 } */
export function cleanStroke(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.p)) return null;
  const p = s.p.slice(0, DRAW.POINTS * 2).map((v) => Math.max(0, Math.min(1000, Math.round(Number(v)))));
  if (p.length < 2 || p.length % 2 || p.some((v) => !Number.isFinite(v))) return null;
  const c = Number.isInteger(s.c) && s.c >= 0 && s.c <= 9 ? s.c : 0, w = Number.isInteger(s.w) && s.w >= 0 && s.w <= 3 ? s.w : 1;
  return { p, c, w };
}

/**
 * people(): 지금 이 방에 있는 사람 [{ pid, name }] (존 상관없음)
 * send(event, payload): 방 모두에게 · sendTo(pid, event, payload): 한 사람에게
 * pickTicket(pid, game, round): 그리는 사람이 사이트에서 제시어를 받을 표
 * wordOk(game, round, word, sig): 사이트가 서명한 제시어인가
 * rewardTicket(pid, game, rank): 1~3등 발자국 표
 * doodled(pid, strokes, until): 꼴등 얼굴 낙서가 끝났다
 * badWord(text): 걸러야 할 말인가
 */
export function createDraw({ now = Date.now, random = Math.random, people, send, sendTo, pickTicket, wordOk, rewardTicket, doodled, badWord = () => false }) {
  let g = null, coolUntil = 0;
  const players = () => [...g.players.entries()].map(([pid, v]) => ({ pid, name: v.name, score: v.score }));
  const view = () => g && {
    id: g.id, phase: g.phase, left: Math.max(0, g.endsAt - now()), host: g.host, players: players(),
    round: g.turn + 1, rounds: DRAW.ROUNDS, drawer: g.drawer,
    ...(g.phase === 'draw' ? { len: [...g.word].length, hint: now() - g.startedAt >= DRAW.HINT_AT ? [...g.word][0] : null, guessed: [...g.guessed] } : {}),
    ...(g.phase === 'reveal' ? { word: g.word, guessed: [...g.guessed] } : {}),
    ...(g.phase === 'doodle' ? { loser: g.loser } : {}),
  };
  const tell = () => send('draw', view());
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
  function startPick() {
    if (g.turn >= DRAW.ROUNDS) return finish();
    const pid = nextDrawer();
    if (!pid || g.players.size < 2) return finish();
    Object.assign(g, { phase: 'pick', drawer: pid, word: null, guessed: new Set(), strokes: [], endsAt: now() + DRAW.PICK });
    tell();
    sendTo(pid, 'draw:pick', { game: g.id, round: g.turn + 1, ticket: pickTicket(pid, g.id, g.turn + 1) });
  }
  function startDraw(word) {
    Object.assign(g, { phase: 'draw', word, startedAt: now(), endsAt: now() + DRAW.ROUND, hinted: false });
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
      Object.assign(g, { phase: 'doodle', loser: last.pid, drawer: null, doodle: [], endsAt: now() + DRAW.DOODLE });
      return tell();
    }
    stop();
  }
  function endDoodle() {
    // 또 꼴등을 하면 전 낙서는 지우고 새 낙서로 덮는다(2026-12-22 사용자 「그전에 낙서한거 없어지고 새로운 낙서로 덮어씌우기」). 아무도 안 그렸으면 그냥 지워진다
    doodled(g.loser, g.doodle, now() + DRAW.DOODLE_HOURS * 3600 * 1000);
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
    /** 방을 떠났다 */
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
    choose(pid, word, sig) {
      if (!g || g.phase !== 'pick' || pid !== g.drawer) return { ok: false, error: '지금은 고를 수 없어요.' };
      if (typeof word !== 'string' || !word || word.length > 12 || !wordOk(g.id, g.turn + 1, word, sig)) return { ok: false, error: '제시어를 확인하지 못했어요.' };
      startDraw(word);
      return { ok: true };
    },
    /** 그리는 사람의 선 하나. 돌려준 값을 방에 흘린다 */
    stroke(pid, s) {
      if (!g) return null;
      const line = cleanStroke(s);
      if (!line) return null;
      if (g.phase === 'draw' && pid === g.drawer) { if (g.strokes.length >= DRAW.STROKES) return null; g.strokes.push(line); return line; }
      if (g.phase === 'doodle' && g.players.has(pid) && pid !== g.loser) { if (g.doodle.length >= DRAW.DOODLE_STROKES) return null; g.doodle.push(line); return line; }
      return null;
    },
    clear(pid) {
      if (!g || g.phase !== 'draw' || pid !== g.drawer) return false;
      g.strokes = [];
      return true;
    },
    /** 맞히기. 맞으면 { right: true }, 틀리면 채팅으로 흘릴 글 */
    guess(pid, text) {
      if (!g || g.phase !== 'draw' || !g.players.has(pid) || pid === g.drawer || g.guessed.has(pid)) return { ok: false };
      const t = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 20);
      if (!t) return { ok: false };
      if (normWord(t) === normWord(g.word)) {
        const k = g.guessed.size;
        g.guessed.add(pid);
        g.players.get(pid).score += Math.max(40, 100 - k * 15);
        const d = g.players.get(g.drawer);
        if (d) d.score += 25;
        send('draw:hit', { pid, name: g.players.get(pid).name });
        sendTo(pid, 'draw:right', { word: g.word });
        const left = [...g.players.keys()].filter((x) => x !== g.drawer && !g.guessed.has(x) && here().has(x));
        if (!left.length) { g.played++; reveal(); } else tell();
        return { ok: true, right: true };
      }
      if (badWord(t)) return { ok: false, error: '고운 말로 맞혀 주세요.' };
      // 정답과 많이 겹치는 글은 다른 사람에게 흘리지 않는다(정답이 새지 않게)
      const nw = normWord(g.word), nt = normWord(t);
      const close = nw.length >= 2 && (nt.includes(nw.slice(0, -1)) || nw.includes(nt) && nt.length >= nw.length - 1);
      return { ok: true, right: false, text: t, close };
    },
    tick(t = now()) {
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
