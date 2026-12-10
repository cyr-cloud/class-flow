import test from 'node:test';
import assert from 'node:assert/strict';
import { clampOffset } from '../lib/ui/useDragMove.ts';

test('끌어 옮긴 카드는 화면 밖으로 나가지 않는다', () => {
  const base = { left: 1700, top: 176, right: 1924, bottom: 476 };
  const view = { w: 1920, h: 1000 };
  assert.deepEqual(clampOffset({ x: -300, y: 50 }, base, view), { x: -300, y: 50 });
  assert.deepEqual(clampOffset({ x: 500, y: 0 }, base, view), { x: 1920 - 8 - 1924, y: 0 });
  assert.deepEqual(clampOffset({ x: -5000, y: -5000 }, base, view), { x: 8 - 1700, y: 8 - 176 });
  // 아래로는 머리(48px)만 남을 때까지
  assert.equal(clampOffset({ x: 0, y: 5000 }, base, view).y, 1000 - 8 - 224);
});
