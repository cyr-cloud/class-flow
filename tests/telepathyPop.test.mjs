import { test } from 'node:test';
import assert from 'node:assert/strict';

test('팀 텔레파시: ✕로 닫은 판은 다시 뜨지 않고, 10분 동안 새 판은 글로만 알린다', async () => {
  const { telepathyPop, skipTelepathy, TELEPATHY_QUIET } = await import('../lib/space/telepathy.ts');
  const g = (id, more = {}) => ({ game: { id, phase: 'write', mine: null, ...more } }), t = 1000;
  assert.equal(telepathyPop(g('a'), null, t), 'open');
  const skip = skipTelepathy(g('a').game, t);
  assert.equal(telepathyPop(g('a'), skip, t + 4000), null, '같은 판');
  assert.equal(telepathyPop(g('b'), skip, t + 60000), 'tell');
  assert.equal(telepathyPop(g('b'), skip, t + TELEPATHY_QUIET + 1), 'open');
  assert.equal(telepathyPop(g('b', { mine: ['가'] }), null, t), null, '이미 낸 판');
  assert.equal(telepathyPop(g('b', { phase: 'done' }), null, t), null);
  const ended = skipTelepathy(g('a', { phase: 'done' }).game, t);
  assert.equal(telepathyPop(g('b'), ended, t + 1), 'open', '끝까지 하고 닫으면 다음 판은 뜬다');
  assert.equal(skipTelepathy(null, t), null);
});
