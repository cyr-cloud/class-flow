import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mayClaim } from '../lib/live/claimRule.ts';

test('진행권 가져오기: 관리자는 늘, 강사는 과정 주인일 때만, 나머지는 못 한다 (CLS-76)', () => {
  assert.equal(mayClaim({ access: 'admin', userId: 'a', roles: ['admin'] }, []), true);
  assert.equal(mayClaim({ access: 'forbidden', userId: 'u1', roles: ['instructor'] }, ['u1']), true);
  assert.equal(mayClaim({ access: 'forbidden', userId: 'u1', roles: ['instructor'] }, ['u2']), false);
  assert.equal(mayClaim({ access: 'forbidden', userId: 'u1', roles: ['student'] }, ['u1']), false);
  assert.equal(mayClaim({ access: 'forbidden', userId: 'u1', roles: ['operator'] }, ['u1']), false);
  assert.equal(mayClaim({ access: 'anonymous', userId: null, roles: [] }, []), false);
});
