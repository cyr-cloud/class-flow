import { createHmac, timingSafeEqual } from 'node:crypto';

export const TRACE_LIFETIME = 5 * 60_000;
export const TRACE_WINDOW = 60 * 60_000;
export const SPRING_BOUNDS = { left: 1900, right: 3700, top: 300, bottom: 1300 };
const ELEMENTS = new Set(['wood', 'fire', 'earth', 'metal', 'water']);
const PLACES = new Set(['village', 'office', 'medieval', 'fantasy']);
const OVERLAP_RADIUS = 117;
const ACTIVE_LIMIT = 5;
const TICKET_LIFETIME = 10_000;

export function readTraceTicket(ticket, secret, account, now) {
  if (typeof ticket !== 'string' || ticket.length > 1024) return null;
  const [data, signature, extra] = ticket.split('.');
  if (!data || !signature || extra !== undefined) return null;
  const expected = Buffer.from(createHmac('sha256', secret).update(`space:trace:${data}`).digest('base64url'));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  const trace = JSON.parse(Buffer.from(data, 'base64url').toString());
  if (trace.account !== account || !ELEMENTS.has(trace.element) || !PLACES.has(trace.place)
    || !Number.isInteger(trace.x) || !Number.isInteger(trace.y) || !Number.isFinite(trace.exp) || trace.exp <= now
    || typeof trace.id !== 'string' || !/^[a-f0-9-]{36}$/.test(trace.id)) return null;
  return trace;
}

function insideSpring({ place, x, y }) {
  return place === 'fantasy' && x >= SPRING_BOUNDS.left && x < SPRING_BOUNDS.right
    && y >= SPRING_BOUNDS.top && y < SPRING_BOUNDS.bottom;
}

export function observeTracePosition(player, before, now, grantSpring, walked = true) {
  player.tracePositions = (player.tracePositions ?? []).filter((spot) => spot.at > now - 4000).slice(-39);
  player.tracePositions.push({ place: player.place, x: player.x, y: player.y, at: now });
  const wasInside = insideSpring(before);
  const isInside = insideSpring(player);
  if (walked && !wasInside && isInside) player.enteredSpring = true;
  if (wasInside && !isInside) {
    if (player.enteredSpring) grantSpring(player.id, now);
    player.enteredSpring = false;
  }
  if (!walked && !wasInside && isInside) player.enteredSpring = false;
}

export function createSpiritTraces() {
  const byAccount = new Map();
  const traces = new Map();

  function usesOf(id, now) {
    const account = byAccount.get(id) ?? { placements: [], springUntil: 0 };
    account.placements = account.placements.filter((use) => use.at > now - (use.counted ? TRACE_WINDOW : TICKET_LIFETIME));
    if (account.springUntil > now || account.placements.length) byAccount.set(id, account);
    else byAccount.delete(id);
    return account;
  }

  function quotaOf(account, now) {
    const limit = account.springUntil > now ? 10 : 5;
    return { limit, remaining: Math.max(0, limit - account.placements.filter((use) => use.counted).length) };
  }

  function active(room, now) {
    return [...traces.values()].filter((trace) => trace.room === room && trace.expiresAt > now);
  }

  function view({ id, element, place, x, y, expiresAt }, now) {
    return { id, element, place, x, y, left: expiresAt - now };
  }

  return {
    spring(id, now) {
      const account = usesOf(id, now);
      account.springUntil = now + TRACE_WINDOW;
      byAccount.set(id, account);
    },
    quota(id, now) {
      return quotaOf(usesOf(id, now), now);
    },
    snapshot(room, now) {
      return active(room, now).map((trace) => view(trace, now));
    },
    prune(now) {
      for (const [id, trace] of traces) if (trace.expiresAt <= now) traces.delete(id);
      for (const id of byAccount.keys()) usesOf(id, now);
    },
    plant(room, player, ticket, now) {
      const account = usesOf(player.id, now);
      const { limit, remaining } = quotaOf(account, now);
      if (account.placements.some((use) => use.id === ticket.id)) return { ok: true, remaining, limit };
      const near = (spot) => spot.place === ticket.place && Math.hypot(spot.x - ticket.x, spot.y - ticket.y) <= 36;
      if (player.place !== ticket.place || player.fly || player.sit || player.focus
        || !(near(player) || player.tracePositions?.some((spot) => spot.at > now - 4000 && near(spot)))) {
        return { ok: false, error: '땅 위에서 다시 심어 주세요.' };
      }
      const own = [...traces.values()].filter((trace) => trace.owner === player.id && trace.expiresAt > now);
      if (!remaining && !own.length) {
        return { ok: false, error: "설치 횟수를 다 썼고 아직 바꿀 내 표식이 없어요." };
      }
      const inRoom = active(room, now);
      const overlapping = inRoom.filter((trace) => trace.place === ticket.place
        && Math.hypot(trace.x - ticket.x, trace.y - ticket.y) <= OVERLAP_RADIUS);
      if (ticket.element === 'fire' && overlapping.some((trace) => trace.element === 'water')) {
        return { ok: false, error: '물 위에서는 불을 심을 수 없어요. 사용 횟수는 그대로예요.' };
      }
      const removed = ticket.element === 'water' || ticket.element === 'earth'
        ? overlapping.filter((trace) => trace.element === 'fire').map((trace) => trace.id) : [];
      const retained = own.filter((trace) => !removed.includes(trace.id));
      const oldest = remaining === 0 ? own[0] : retained.length >= ACTIVE_LIMIT ? retained[0] : null;
      const removedElsewhere = oldest && oldest.room !== room ? oldest.id : null;
      if (oldest) {
        traces.delete(oldest.id);
        if (!removedElsewhere && !removed.includes(oldest.id)) removed.push(oldest.id);
      }
      for (const id of removed) traces.delete(id);
      const trace = { id: ticket.id, owner: player.id, element: ticket.element, place: ticket.place, x: ticket.x, y: ticket.y, room, expiresAt: now + TRACE_LIFETIME };
      traces.set(trace.id, trace);
      account.placements.push({ id: ticket.id, at: now, counted: remaining > 0 });
      byAccount.set(player.id, account);
      return {
        ok: true, remaining: Math.max(0, remaining - 1), limit, added: view(trace, now), removed,
        ...(oldest && { replaced: true }), ...(removedElsewhere && { removedElsewhere }),
      };
    },
  };
}
