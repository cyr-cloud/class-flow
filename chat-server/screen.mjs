// 발표 무대 전광판 (GAME-60). 무엇을 언제부터 트는지와 신청곡 목록만 맞춘다. 재생은 각자의 화면에서 유튜브 공식 재생기가 한다.
// 신청곡은 열 곡까지 저장해 두고 끝없이 돌려 튼다(2026-12-02 사용자 결정). 서버를 다시 켜도 남는다.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const SPOT = { x: 3400, y: 2230 };
export const NEAR = 620;
export const MAX_LIST = 10;
export const MINE = 3;
export const TURN = 10 * 60 * 1000; // 목록에 다른 곡이 있으면 한 곡은 10분까지
/** 12월에 신청곡이 없을 때 흐르는 캐롤. 외부 재생이 되는지 2026-12-01 확인 */
export const CAROLS = [
  { v: 'v3J99bdwdgU', title: '크리스마스 캐롤 피아노 · 몽렉싱피아노' },
  { v: '6gJTJLG2pW8', title: '크리스마스 캐롤 재즈 · 더 코지 재즈 카페' },
  { v: 'qwdzIECTqn8', title: 'Christmas Lofi · Lofi Girl' },
];

/** 사이트가 유튜브에 확인하고 준 표. 남의 표·지난 표·고친 표는 안 받는다 */
export function verifyVideo(ticket, secret, actorId, t = Date.now()) {
  if (typeof ticket !== 'string' || ticket.length > 1024) throw Error('링크를 다시 확인해 주세요.');
  const [data, signature, extra] = ticket.split('.');
  const expected = createHmac('sha256', secret).update(`video:${data || ''}`).digest('base64url');
  if (extra || !signature || signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw Error('링크를 다시 확인해 주세요.');
  const d = JSON.parse(Buffer.from(data, 'base64url').toString());
  if (d.id !== actorId || !/^[\w-]{11}$/.test(d.v) || typeof d.title !== 'string' || !d.title || d.title.length > 80 || !Number.isFinite(d.exp) || d.exp <= t) throw Error('링크를 다시 확인해 주세요.');
  return { v: d.v, title: d.title };
}

/** 선물상자 전설 캐릭터 축하 표(GAME-94). 사이트가 서명, 본인 것만, 2분 안에 */
export function verifyLucky(ticket, secret, actorId, t = Date.now()) {
  if (typeof ticket !== 'string' || ticket.length > 1024) throw Error('표가 올바르지 않아요.');
  const [data, signature, extra] = ticket.split('.');
  const expected = createHmac('sha256', secret).update(`lucky:${data || ''}`).digest('base64url');
  if (extra || !signature || signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw Error('표가 올바르지 않아요.');
  const d = JSON.parse(Buffer.from(data, 'base64url').toString());
  if (d.id !== actorId || typeof d.char !== 'string' || !d.char || d.char.length > 30 || typeof d.n !== 'string' || !Number.isFinite(d.exp) || d.exp <= t) throw Error('표가 올바르지 않아요.');
  return { char: d.char, n: d.n, exp: d.exp };
}

export function createScreen({ now, send, december, save = () => {} }) {
  const banned = new Set(); // 관리자가 내린 영상
  let cur = null, turn = -1, seq = 0, list = []; // list: { n, v, title, by, owner, fresh }
  const watchers = new Set(), votes = new Set(), backs = new Set(), ended = new Set(), added = new Map();
  const need = () => Math.max(1, Math.ceil(watchers.size / 2));
  const view = () => ({
    now: cur && { n: cur.n, v: cur.v, title: cur.title, by: cur.by, ms: now() - cur.at },
    queue: list.map((q) => ({ n: q.n, title: q.title, by: q.by, on: !!cur && cur.id === q.n })), votes: votes.size, backs: backs.size, need: need(),
  });
  const tell = () => send(view());
  const keep = () => save({ list: list.map(({ v, title, by, owner }) => ({ v, title, by, owner })), banned: [...banned].slice(-200) });
  // cur.id는 목록의 번호, cur.n은 틀 때마다 새 번호(같은 곡을 다시 틀어도 화면이 새로 연다)
  function play(q) {
    q.fresh = false;
    cur = { ...q, id: q.n, n: ++seq, at: now() };
  }
  function next() {
    votes.clear(); backs.clear(); ended.clear();
    if (list.length) {
      // 아직 안 튼 신청곡 중 가장 최근 것부터(2026-12-02 학생 요청), 없으면 지금 곡의 다음 곡. 끝까지 가면 처음으로
      const i = list.findIndex((q) => q.n === cur?.id);
      play(list.findLast((q) => q.fresh) ?? list[(i < 0 ? (cur?.after ?? 0) : i + 1) % list.length]);
    } else if (december()) {
      const carols = CAROLS.filter((c) => !banned.has(c.v));
      turn++;
      cur = carols.length ? { ...carols[turn % carols.length], id: 0, n: ++seq, by: null, owner: null, at: now() } : null;
    } else cur = null;
    tell();
  }
  /** 이전 곡(2026-12-11 사용자 요청): 목록에서 지금 곡 바로 앞 곡, 맨 앞이면 맨 뒤로. 캐롤만 흐르면 앞 캐롤 */
  function prev() {
    votes.clear(); backs.clear(); ended.clear();
    if (list.length) {
      const i = list.findIndex((q) => q.n === cur?.id);
      const j = (i < 0 ? (cur?.after ?? 0) : i) - 1;
      play(list[((j % list.length) + list.length) % list.length]);
    } else if (december()) {
      const carols = CAROLS.filter((c) => !banned.has(c.v));
      turn = Math.max(0, turn - 1);
      cur = carols.length ? { ...carols[turn % carols.length], id: 0, n: ++seq, by: null, owner: null, at: now() } : null;
    } else cur = null;
    tell();
  }
  function drop(n) {
    const i = list.findIndex((q) => q.n === n);
    if (i < 0) return;
    if (cur?.id === n) cur.after = i; // 지운 자리부터 이어서
    list.splice(i, 1);
  }
  return {
    view,
    /** 저장해 둔 목록 되살리기. 그사이 신청한 곡은 남긴다 */
    restore(data) {
      for (const v of Array.isArray(data?.banned) ? data.banned : []) if (/^[\w-]{11}$/.test(v)) banned.add(v);
      for (const q of Array.isArray(data?.list) ? data.list : []) {
        if (list.length >= MAX_LIST || !/^[\w-]{11}$/.test(q?.v) || typeof q.title !== 'string' || typeof q.by !== 'string' || typeof q.owner !== 'string' || banned.has(q.v) || list.some((x) => x.v === q.v)) continue;
        list.push({ v: q.v, title: q.title, by: q.by, owner: q.owner, n: ++seq, fresh: false });
      }
      if (list.length && (!cur || !cur.owner)) next();
    },
    tick() {
      if (!cur && (list.length || december())) return next();
      if (cur && list.length && (list.length > 1 || !list.some((q) => q.n === cur.id)) && now() - cur.at > TURN) next();
    },
    add(actor, name, video) {
      if (banned.has(video.v)) return '관리자가 내린 영상이에요.';
      if (now() - (added.get(actor) ?? -1e9) < 15000) return '조금 뒤에 다시 신청해 주세요.';
      if (list.some((q) => q.v === video.v)) return '이미 목록에 있는 영상이에요.';
      if (list.filter((q) => q.owner === actor).length >= MINE) return `한 사람이 ${MINE}곡까지 넣을 수 있어요. 내 곡을 지우고 넣어 주세요.`;
      if (list.length >= MAX_LIST) {
        // 가득 차면 이미 튼 곡 중 가장 오래된 것을 뺀다
        const old = list.find((q) => !q.fresh && q.n !== cur?.id);
        if (!old) return '목록이 가득 찼어요. 잠시 뒤에 신청해 주세요.';
        drop(old.n);
      }
      added.set(actor, now());
      list.push({ ...video, n: ++seq, by: name, owner: actor, fresh: true });
      keep();
      // 캐롤만 흐르고 있었으면 바로 튼다
      if (!cur || !cur.owner) next(); else tell();
      return null;
    },
    /** 다음 곡: 관리자는 영상을 내리고, 신청한 사람은 바로, 나머지는 듣는 사람의 절반 */
    skip(actor, admin) {
      if (!cur) return '재생 중인 곡이 없어요.';
      if (admin) { banned.add(cur.v); drop(cur.id); keep(); next(); return null; }
      if (cur.owner === actor) { next(); return null; }
      if (!watchers.has(actor)) return '노래를 켠 사람만 투표할 수 있어요. 아래 🔇 버튼으로 노래를 켜 주세요.';
      votes.add(actor);
      if (votes.size >= need()) next(); else tell();
      return null;
    },
    /** 이전 곡: 관리자와 지금 곡을 신청한 사람은 바로, 나머지는 듣는 사람의 절반 */
    back(actor, admin) {
      if (!cur) return '재생 중인 곡이 없어요.';
      if (admin || cur.owner === actor) { prev(); return null; }
      if (!watchers.has(actor)) return '노래를 켠 사람만 투표할 수 있어요. 아래 🔇 버튼으로 노래를 켜 주세요.';
      backs.add(actor);
      if (backs.size >= need()) prev(); else tell();
      return null;
    },
    /** 관리자: 내리지 않고 다음 곡으로 */
    pass(admin) { if (!admin) return '관리자만 할 수 있어요.'; if (!cur) return '재생 중인 곡이 없어요.'; next(); return null; },
    remove(actor, admin, n) {
      const q = list.find((x) => x.n === n && (admin || x.owner === actor));
      if (!q) return '지울 수 없어요.';
      if (admin && q.owner !== actor) banned.add(q.v);
      const now_ = cur?.id === n;
      drop(n);
      keep();
      if (now_) next(); else tell();
      return null;
    },
    /** 끝났다고 알린 사람이 듣는 사람의 절반이면 다음 곡 */
    end(actor, n) {
      if (!cur || cur.n !== n || !watchers.has(actor) || now() - cur.at < 4000) return;
      ended.add(actor);
      if (ended.size >= need()) next();
    },
    watch(actor, on) {
      if (on) watchers.add(actor); else { watchers.delete(actor); votes.delete(actor); backs.delete(actor); ended.delete(actor); }
      if (cur && votes.size && votes.size >= need()) next(); else if (cur && backs.size && backs.size >= need()) prev(); else if (cur && ended.size && ended.size >= need()) next();
    },
    leave(actor) { this.watch(actor, false); },
  };
}
