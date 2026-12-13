import test from 'node:test';
import assert from 'node:assert/strict';
import { createSpiritTraces, TRACE_LIFETIME, TRACE_BOOST, TRACE_MAX_LIFETIME } from './spirit-trace.mjs';

const elements = ['wood', 'fire', 'earth', 'metal', 'water'];
const point = { place: 'village', x: 2100, y: 1500 };
test('reaction feedback follows actual changes, persists boost, and never replays', () => {
  const system = createSpiritTraces();
  assert.equal(plant(system, 'water', 'water').reactions, undefined);
  const grown = plant(system, 'wood', 'wood', 2000);
  assert.equal(grown.added.boosted, true);
  assert.equal(grown.reactions[0].kind, 'generate');
  assert.equal(grown.reactions[0].bonus, TRACE_BOOST);
  assert.equal(system.snapshot('room', 3000).find(t => t.id === 'wood').boosted, true);
  assert.equal(plant(system, 'wood', 'wood', 3000).reactions, undefined);
  const removed = plant(system, 'metal', 'metal', 4000);
  assert.deepEqual(removed.removed, ['wood']);
  const destruction = removed.reactions.find(r => r.kind === 'control');
  assert.equal(destruction.id, 'wood');
  assert.equal(destruction.boosted, true);
  const blocked = plant(system, 'fire', 'fire', 5000);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reactions[0].kind, 'blocked');
  assert.equal(blocked.removed, undefined);
});
test('maximum lifetime feedback reports zero; quota replacement is not control', () => {
  const system = createSpiritTraces();
  plant(system, 'fire', 'fire');
  let result;
  for (let i = 0; i < 6; i++) result = plant(system, `wood${i}`, 'wood', 2000, point, 'room', 'gardener');
  assert.equal(result.reactions.find(r => r.kind === 'generate').bonus, 0);
  assert.ok(result.removed.includes('wood0'));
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
    if (distance === 2) {
      assert.equal(result.ok, false); // existing element controls incoming
      assert.equal(system.snapshot('room', 2000).length, 1);
    } else {
      assert.equal(result.ok, true);
      assert.deepEqual(result.removed, distance === 3 ? ['old'] : []);
      assert.equal(result.added.left, TRACE_LIFETIME + (distance === 1 ? TRACE_BOOST : 0));
      assert.equal(result.updated?.[0]?.left, distance === 4 ? TRACE_LIFETIME - 1000 + TRACE_BOOST : undefined);
      assert.equal(system.snapshot('room', 2000).length, distance === 3 ? 1 : 2);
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

test('a new beneficiary gets only one boost even with multiple supporting traces', () => {
  const system = createSpiritTraces();
  plant(system, 'wood1', 'wood');
  plant(system, 'wood2', 'wood');
  assert.equal(plant(system, 'fire', 'fire').added.left, TRACE_LIFETIME + TRACE_BOOST);
});

test('blocked planting is atomic even when another overlapping trace could be removed or boosted', () => {
  const system = createSpiritTraces();
  plant(system, 'water', 'water', 1000, { ...point, x: 2000 });
  plant(system, 'metal', 'metal', 1000, { ...point, x: 2200 });
  const before = system.snapshot('room', 2000);
  assert.equal(plant(system, 'fire', 'fire', 2000).ok, false);
  assert.deepEqual(system.snapshot('room', 2000), before);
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

test('a trace replaced by the active limit cannot support the new trace', () => {
  const system = createSpiritTraces();
  plant(system, 'wood', 'wood', 1000, point, 'room', 'owner');
  for (let i = 0; i < 4; i++) plant(system, `far${i}`, 'wood', 1001 + i, { ...point, x: 3000 }, 'room', 'owner');
  const result = plant(system, 'fire', 'fire', 2000, point, 'room', 'owner');
  assert.deepEqual(result.removed, ['wood']);
  assert.equal(result.added.left, TRACE_LIFETIME);
});
