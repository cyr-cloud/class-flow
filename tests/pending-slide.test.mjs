import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPendingSlide} from '../lib/live/pendingSlide.ts';

test('rapid moves count from the slide already requested', () => {
  const p = createPendingSlide();
  const sent = [], done = [];
  for (let i = 0; i < 3; i++) { const n = p.from(1) + 1; sent.push(n); done.push(p.start(n)); }
  assert.deepEqual(sent, [2, 3, 4]);
  assert.equal(p.from(1) - 1, 3); // 바로 「이전」을 눌러도 가려던 장에서 한 장 뒤로
  done[0](); done[0](); // 같은 응답을 두 번 알려도 한 번만 센다
  assert.equal(p.from(2), 4);
  done[1](); done[2]();
  assert.equal(p.from(4), 4);
});

test('after every request settles, a failed move falls back to the server slide', () => {
  const p = createPendingSlide();
  p.start(9)();
  assert.equal(p.from(3), 3);
});
