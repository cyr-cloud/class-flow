import { createHmac, timingSafeEqual } from 'node:crypto';

export const TRACE_LIFETIME = 5 * 60_000;
export const TRACE_BOOST = 60_000;
export const TRACE_MAX_LIFETIME = 10 * 60_000;
// 전통 오행의 상생·상극 순환. 시간 연장은 게임 규칙이다.
const GENERATES = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
const CONTROLS = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };
const NAMES = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' };
export const TRACE_WINDOW = 60 * 60_000;
export const SPRING_BOUNDS = { left: 1900, right: 3700, top: 300, bottom: 1300 };
const ELEMENTS = new Set(['wood', 'fire', 'earth', 'metal', 'water']);
const PLACES = new Set(['village', 'office', 'medieval', 'fantasy']);
const OVERLAP_RADIUS = 117;
const ACTIVE_LIMIT = 5;
const SPRING_LIMIT = 10;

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

export function insideSpring({ place, x, y }) {
  return place === 'fantasy' && x >= SPRING_BOUNDS.left && x < SPRING_BOUNDS.right
    && y >= SPRING_BOUNDS.top && y < SPRING_BOUNDS.bottom;
}

// 샘 보너스는 지나가기만 해서는 받지 않는다. 샘에서 E를 눌러 받는다(GAME-166k, 2026-12-13 사용자 결정) → space.mjs 'spirit:spring'
export function observeTracePosition(player, now) {
  player.tracePositions = (player.tracePositions ?? []).filter((spot) => spot.at > now - 4000).slice(-39);
  player.tracePositions.push({ place: player.place, x: player.x, y: player.y, at: now });
}

// 표식은 횟수 제한 없이 심는다(GAME-166l, 2026-12-13 사용자 「한시간에 다섯번 제한 없애 … 5개까지만 보이게」).
// 한 사람이 동시에 둘 수 있는 수만 있다: 5개, 정령의 샘 기운을 받으면 1시간 동안 10개. 넘으면 가장 오래된 것부터 사라진다.
// quota = { limit, remaining: 새 표식이 옛 표식을 밀어내기 전까지 남은 자리 }
export function createSpiritTraces() {
  const springs = new Map();
  const traces = new Map();
  const absorbed = new Map();

  const limitOf = (id, now) => ((springs.get(id) ?? 0) > now ? SPRING_LIMIT : ACTIVE_LIMIT);
  // Map은 넣은 순서를 지키므로 앞이 가장 오래된 표식이다
  const ownOf = (id, now) => [...traces.values()].filter((trace) => trace.owner === id && trace.expiresAt > now);
  function quotaOf(id, now) {
    const limit = limitOf(id, now);
    return { limit, remaining: Math.max(0, limit - ownOf(id, now).length) };
  }
  function active(room, now) {
    return [...traces.values()].filter((trace) => trace.room === room && trace.expiresAt > now);
  }
  function view({ id, element, place, x, y, expiresAt, plantedAt }, now) {
    const boost = Math.round((expiresAt - plantedAt - TRACE_LIFETIME) / TRACE_BOOST);
    return { id, element, place, x, y, left: expiresAt - now,
      ...(boost > 0 && { boosted: true, boost }) };
  }

  return {
    spring(id, now) { springs.set(id, now + TRACE_WINDOW); },
    quota: quotaOf,
    snapshot(room, now) {
      return active(room, now).map((trace) => view(trace, now));
    },
    prune(now) {
      for (const [id, trace] of traces) if (trace.expiresAt <= now) traces.delete(id);
      for (const [id, until] of springs) if (until <= now) springs.delete(id);
      for (const [id, until] of absorbed) if (until <= now) absorbed.delete(id);
    },
    plant(room, player, ticket, now) {
      // 같은 표로 다시 보낸 요청은 한 번만 심는다
      if ((traces.get(ticket.id)?.expiresAt ?? 0) > now || (absorbed.get(ticket.id) ?? 0) > now) return { ok: true, ...quotaOf(player.id, now) };
      const near = (spot) => spot.place === ticket.place && Math.hypot(spot.x - ticket.x, spot.y - ticket.y) <= 36;
      if (player.place !== ticket.place || player.fly || player.sit || player.focus
        || !(near(player) || player.tracePositions?.some((spot) => spot.at > now - 4000 && near(spot)))) {
        return { ok: false, error: '땅 위에서 다시 심어 주세요.' };
      }
      const overlapping = active(room, now).filter((trace) => trace.place === ticket.place
        && Math.hypot(trace.x - ticket.x, trace.y - ticket.y) <= OVERLAP_RADIUS);
      const blocker = overlapping.find((trace) => CONTROLS[trace.element] === ticket.element);
      if (blocker) {
        return { ok: false, error: `상극 · ${NAMES[blocker.element]} → ${NAMES[ticket.element]}: 이곳에는 심을 수 없어요.`,
          reactions: [{ id: ticket.id, kind: 'blocked', element: ticket.element, source: blocker.element, place: ticket.place, x: ticket.x, y: ticket.y }] };
      }
      const reactions = overlapping.filter((trace) => CONTROLS[ticket.element] === trace.element)
        .map((trace) => ({ id: trace.id, kind: 'control', element: trace.element, source: ticket.element, place: trace.place, x: trace.x, y: trace.y,
          ...(trace.expiresAt > trace.plantedAt + TRACE_LIFETIME && { boosted: true }) }));
      const removed = overlapping.filter((trace) => CONTROLS[ticket.element] === trace.element).map((trace) => trace.id);
      for (const id of removed) traces.delete(id);
      // 상생은 한 방향만(2026-12-14 사용자 「한방향으로만 가야지」): 새 기운이 기존 표식을 키울 때(수생목처럼 물→나무)만
      // 기존 표식이 커지고 새 기운은 흡수된다. 거꾸로(기존 나무 옆에 불)는 아무 일 없이 둘 다 따로 남는다.
      const growing = overlapping.filter((other) => traces.has(other.id) && GENERATES[ticket.element] === other.element);
      if (growing.length) {
        const updated = growing.map((other) => {
          const until = Math.min(other.expiresAt + TRACE_BOOST, other.plantedAt + TRACE_MAX_LIFETIME);
          reactions.push({ id: other.id, kind: 'generate', element: other.element, source: ticket.element,
            place: other.place, x: other.x, y: other.y, bonus: until - other.expiresAt });
          other.expiresAt = until;
          return view(other, now);
        });
        absorbed.set(ticket.id, Math.max(ticket.exp ?? now, now + TRACE_MAX_LIFETIME));
        return { ok: true, ...quotaOf(player.id, now), absorbed: true, updated, removed, reactions };
      }
      // 자리가 차 있으면 가장 오래된 내 표식부터 비운다(샘 기운이 끝나 한도가 줄었으면 여러 개)
      const limit = limitOf(player.id, now), own = ownOf(player.id, now);
      const dropped = own.slice(0, Math.max(0, own.length - limit + 1));
      const removedElsewhere = [];
      for (const old of dropped) {
        traces.delete(old.id);
        (old.room === room ? removed : removedElsewhere).push(old.id);
      }
      const trace = { id: ticket.id, owner: player.id, element: ticket.element, place: ticket.place, x: ticket.x, y: ticket.y, room, plantedAt: now, expiresAt: now + TRACE_LIFETIME };
      traces.set(trace.id, trace);
      return {
        ok: true, ...quotaOf(player.id, now), added: view(trace, now), removed,
        ...(reactions.length && { reactions }),
        ...(dropped.length && { replaced: true }), ...(removedElsewhere.length && { removedElsewhere }),
      };
    },
  };
}
