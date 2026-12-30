import test from "node:test";
import assert from "node:assert/strict";
import { progressPick, progressShown } from "../lib/lecture/progressPick.ts";

test("새로 누르면 그것을 고른다", () => {
  assert.deepEqual(progressPick([], 1), [1]);
  assert.deepEqual(progressPick([1], 0), [0]);
  assert.deepEqual(progressPick([1], 3), [3]);
});
test("다시 누르면 앞 Step을 끝낸 상태로, 첫 Step이면 빈 상태로 돌아간다", () => {
  assert.deepEqual(progressPick([1], 1), []);
  assert.deepEqual(progressPick([0], 0), []);
  assert.deepEqual(progressPick([5], 5), [3]);
  assert.deepEqual(progressPick([4], 4), [3]);
});

test('앞 Step은 끝낸 것으로 함께 켜진다', () => {
  assert.deepEqual(progressShown([]), []);
  assert.deepEqual(progressShown([1]), [1]);
  assert.deepEqual(progressShown([3]), [1, 3]);
  assert.deepEqual(progressShown([5]), [1, 3, 5]);
  assert.deepEqual(progressShown([0]), [0]);
  assert.deepEqual(progressShown([4]), [1, 3, 4]);
});
