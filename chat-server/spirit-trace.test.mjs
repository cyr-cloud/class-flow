import test from 'node:test';
import assert from 'node:assert/strict';
import { createSpiritTraces, TRACE_LIFETIME, TRACE_BOOST, TRACE_MAX_LIFETIME } from './spirit-trace.mjs';

const elements = ['wood', 'fire', 'earth', 'metal', 'water'];
const point = { place: 'village', x: 2100, y: 1500 };
test('reaction feedback follows actual changes, persists boost, and never replays', () => {
  const system = createSpiritTraces();
  assert.equal(plant(system, 'wood', 'wood').reactions, undefined);
  const grown = plant(system, 'water', 'water', 2000);
  assert.equal(grown.added, undefined);
  assert.equal(grown.updated[0].boosted, true);
  assert.equal(grown.reactions[0].kind, 'generate');
  assert.equal(grown.reactions[0].bonus, TRACE_BOOST);
  assert.equal(system.snapshot('room', 3000).find(t => t.id === 'wood').boosted, true);
  assert.equal(plant(system, 'water', 'water', 3000).reactions, undefined);
  const removed = plant(system, 'metal', 'metal', 4000);
  assert.deepEqual(removed.removed, ['wood']);
  const destruction = removed.reactions.find(r => r.kind === 'control');
  assert.equal(destruction.id, 'wood');
  assert.equal(destruction.boosted, true);
  const reverse = plant(system, 'reverse-wood', 'wood', 5000); // 기존 쇠가 나무를 이기는 거꾸로 방향: 아무 일 없음
  assert.equal(reverse.ok, true);
  assert.equal(reverse.reactions, undefined);
  assert.deepEqual(reverse.removed, []);
});
test('maximum lifetime feedback reports zero; quota replacement is not control', () => {
  const system = createSpiritTraces();
  plant(system, 'fire', 'fire');
  let result;
  for (let i = 0; i < 6; i++) result = plant(system, `wood${i}`, 'wood', 2000, point, 'room', 'gardener');
  assert.equal(result.reactions.find(r => r.kind === 'generate').bonus, 0);
  assert.deepEqual(result.removed, []);
  assert.equal(system.snapshot('room', 2000).length, 1);
  assert.equal(result.reactions.some(r => r.kind === 'control'), false);
});
function plant(system, id, element, now = 1000, position = point, room = 'room', owner = id) {
  return system.plant(room, { ...position, id: owner }, { ...position, id, element }, now);
}

// Expected outcomes are derived from the two independent five-element cycles.
for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
  test(`five elements: ${elements[i]} then ${elements[j]}`, () => {
    const system = createSpiritTraces();
    plant(system, 'old', elements[i]);
    const result = plant(system, 'new', elements[j], 2000);
    const distance = (j - i + 5) % 5;
    {
      assert.equal(result.ok, true);
      assert.deepEqual(result.removed, distance === 3 ? ['old'] : []);
      const generates = distance === 4; // 새 기운이 기존 기운을 키울 때만(한 방향)
      assert.equal(result.added?.left, generates ? undefined : TRACE_LIFETIME);
      assert.equal(result.updated?.[0]?.left, generates ? TRACE_LIFETIME - 1000 + TRACE_BOOST : undefined);
      assert.equal(system.snapshot('room', 2000).length, distance === 0 || distance === 1 || distance === 2 ? 2 : 1); // 같은 기운·거꾸로 상생·거꾸로 상극은 둘 다 남는다
      if (generates) assert.equal(system.snapshot('room', 2000)[0].id, 'old');
    }
  });
}

test('support is capped at ten minutes from planting and replay never boosts twice', () => {
  const system = createSpiritTraces();
  plant(system, 'fire', 'fire');
  for (let i = 0; i < 12; i++) {
    plant(system, `wood${i}`, 'wood', 2000 + i);
    const before = system.snapshot('room', 2000 + i);
    plant(system, `wood${i}`, 'wood', 2000 + i);
    assert.deepEqual(system.snapshot('room', 2000 + i), before);
  }
  assert.equal(system.snapshot('room', 3000).find(t => t.id === 'fire').left, TRACE_MAX_LIFETIME - 2000);
  assert.ok(!system.snapshot('room', 1000 + TRACE_MAX_LIFETIME).some(t => t.id === 'fire'));
  assert.equal(system.quota('fire', 1000 + TRACE_MAX_LIFETIME).remaining, 5);
});

test('existing neighboring traces grow once each and the new trace never persists', () => {
  const system = createSpiritTraces();
  plant(system, 'wood1', 'wood');
  plant(system, 'wood2', 'wood');
  const result = plant(system, 'water', 'water');
  assert.equal(result.added, undefined);
  assert.deepEqual(result.updated.map(t => t.left), [TRACE_LIFETIME + TRACE_BOOST, TRACE_LIFETIME + TRACE_BOOST]);
  assert.deepEqual(system.snapshot('room', 1000).map(t => t.id), ['wood1', 'wood2']);
});

test('control is one-way: an existing trace that would beat the new one does not block it', () => {
  const system = createSpiritTraces();
  plant(system, 'water', 'water', 1000, { ...point, x: 2000 });
  plant(system, 'metal', 'metal', 1000, { ...point, x: 2200 });
  const result = plant(system, 'fire', 'fire', 2000); // 불은 쇠를 이기고(쇠 사라짐), 기존 물은 불을 막지 않는다
  assert.equal(result.ok, true);
  assert.deepEqual(result.removed, ['metal']);
  assert.deepEqual(system.snapshot('room', 2000).map(t => t.id).sort(), ['fire', 'water']);
});

test('distance, room, place and expiry isolate interactions', () => {
  for (const [position, room, now] of [
    [{ ...point, x: point.x + 118 }, 'room', 2000],
    [point, 'elsewhere', 2000],
    [{ ...point, place: 'fantasy' }, 'room', 2000],
    [point, 'room', 1000 + TRACE_LIFETIME],
  ]) {
    const system = createSpiritTraces();
    plant(system, 'water', 'water');
    assert.equal(plant(system, 'fire', 'fire', now, position, room).added.left, TRACE_LIFETIME);
  }
});

test('absorbed planting at the active limit preserves the existing trace and quota', () => {
  const system = createSpiritTraces();
  plant(system, 'wood', 'wood', 1000, point, 'room', 'owner');
  for (let i = 0; i < 4; i++) plant(system, `far${i}`, 'wood', 1001 + i, { ...point, x: 3000 }, 'room', 'owner');
  const result = plant(system, 'water', 'water', 2000, point, 'room', 'owner');
  assert.deepEqual(result.removed, []);
  assert.equal(result.added, undefined);
  assert.equal(result.remaining, 0);
  assert.equal(system.snapshot('room', 2000).length, 5);
  assert.equal(system.snapshot('room', 2000).find(t => t.id === 'wood').boosted, true);
});

test('generation is one-way: an existing trace that feeds the new one leaves both alone', () => {
  const system = createSpiritTraces();
  plant(system, 'wood', 'wood');
  const result = plant(system, 'fire', 'fire', 2000);
  assert.equal(result.added.left, TRACE_LIFETIME);
  assert.equal(result.updated, undefined);
  assert.equal(result.reactions, undefined);
  assert.equal(system.snapshot('room', 2000).length, 2);
});

test('boost level counts each minute of support for the marker size', () => {
  const system = createSpiritTraces();
  plant(system, 'wood', 'wood');
  plant(system, 'w1', 'water', 2000);
  plant(system, 'w2', 'water', 3000);
  const wood = system.snapshot('room', 3000).find(t => t.id === 'wood');
  assert.equal(wood.boost, 2);
});

test('날 때(드래곤·날개)도 발밑에 심고, 땅에 앉았거나 집중 중이면 막는다', () => {
  const system = createSpiritTraces();
  const at = (extra) => system.plant('room', { ...point, id: 'u', ...extra }, { ...point, id: 't' + JSON.stringify(extra), element: 'fire' }, 1000);
  assert.ok(at({ fly: true }).added);
  assert.ok(at({ fly: true, sit: true }).added);
  assert.equal(at({ sit: true }).ok, false);
  assert.equal(at({ focus: { topic: 'x' } }).ok, false);
});
