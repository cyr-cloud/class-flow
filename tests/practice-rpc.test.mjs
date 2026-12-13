import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isMissingPracticeFunction } from '../lib/practice/rpc.ts';
test('새 함수가 없는 경우에만 구버전으로 전환한다', () => {
  for (const code of ['PGRST202', '42883']) assert.equal(isMissingPracticeFunction({ code }), true);
  for (const code of ['42501', 'PGRST301', '08006', '22023', 'P0001']) assert.equal(isMissingPracticeFunction({ code }), false);
  assert.equal(isMissingPracticeFunction(null), false);
});
