// 발표 무대 전광판 (GAME-60). 무엇을 언제부터 트는지와 신청곡 순서만 맞춘다. 재생은 각자의 화면에서 유튜브 공식 재생기가 한다.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const SPOT = { x: 3400, y: 2230 };
export const NEAR = 620;
export const MAX_QUEUE = 20;
export const TURN = 10 * 60 * 1000; // 기다리는 곡이 있으면 한 곡은 10분까지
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

export function createScreen({ now, send, december }) {
  const banned = new Set(); // 관리자가 내린 영상
  let cur = null, turn = -1, seq = 0;
  const queue = [], watchers = new Set(), votes = new Set(), ended = new Set(), added = new Map();
  const need = () => Math.max(1, Math.ceil(watchers.size / 2));
  const view = () => ({
    now: cur && { n: cur.n, v: cur.v, title: cur.title, by: cur.by, ms: now() - cur.at },
    queue: queue.map((q) => ({ n: q.n, title: q.title, by: q.by })), votes: votes.size, need: need(),
  });
  const tell = () => send(view());
  function next() {
    votes.clear(); ended.clear();
    const q = queue.shift();
    if (q) cur = { ...q, at: now() };
    else if (december()) {
      const list = CAROLS.filter((c) => !banned.has(c.v));
      turn++;
      cur = list.length ? { ...list[turn % list.length], n: ++seq, by: null, owner: null, at: now() } : null;
    } else cur = null;
    tell();
  }
  return {
    view,
    tick() {
      if (!cur && (queue.length || december())) return next();
      if (cur && queue.length && now() - cur.at > TURN) next();
    },
    add(actor, name, video) {
      if (banned.has(video.v)) return '관리자가 내린 영상이에요.';
      if (now() - (added.get(actor) ?? -1e9) < 15000) return '조금 뒤에 다시 신청해 주세요.';
      if (queue.length >= MAX_QUEUE) return '신청곡이 가득 찼어요.';
      if (queue.filter((q) => q.owner === actor).length >= 2) return '신청은 한 사람 두 곡까지 기다릴 수 있어요.';
      if (queue.some((q) => q.v === video.v) || (cur?.owner && cur.v === video.v)) return '이미 신청된 영상이에요.';
      added.set(actor, now());
      queue.push({ ...video, n: ++seq, by: name, owner: actor });
      // 캐롤만 흐르고 있었으면 바로 튼다
      if (!cur || !cur.owner) next(); else tell();
      return null;
    },
    /** 다음 곡: 관리자와 신청한 사람은 바로, 나머지는 듣는 사람의 절반 */
    skip(actor, admin) {
      if (!cur) return '재생 중인 곡이 없어요.';
      if (admin) { banned.add(cur.v); next(); return null; }
      if (cur.owner === actor) { next(); return null; }
      if (!watchers.has(actor)) return '전광판을 켜고 듣는 사람만 투표할 수 있어요.';
      votes.add(actor);
      if (votes.size >= need()) next(); else tell();
      return null;
    },
    remove(actor, admin, n) {
      const i = queue.findIndex((q) => q.n === n && (admin || q.owner === actor));
      if (i < 0) return '지울 수 없어요.';
      if (admin && queue[i].owner !== actor) banned.add(queue[i].v);
      queue.splice(i, 1);
      tell();
      return null;
    },
    /** 끝났다고 알린 사람이 듣는 사람의 절반이면 다음 곡 */
    end(actor, n) {
      if (!cur || cur.n !== n || !watchers.has(actor) || now() - cur.at < 4000) return;
      ended.add(actor);
      if (ended.size >= need()) next();
    },
    watch(actor, on) {
      if (on) watchers.add(actor); else { watchers.delete(actor); votes.delete(actor); ended.delete(actor); }
      if (cur && votes.size && votes.size >= need()) next(); else if (cur && ended.size && ended.size >= need()) next();
    },
    leave(actor) { this.watch(actor, false); },
  };
}
