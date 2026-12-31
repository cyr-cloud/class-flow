import test from 'node:test';
import assert from 'node:assert/strict';
import { inviteCode, invitePath, inviteUrl } from '../lib/invite/model.ts';
import { personal } from '../lib/notices/model.ts';
import { footprintLabel } from '../lib/footprints/level.ts';

test('초대 코드: 한글 · 소문자 · 주소로 바뀐 글자를 읽고, 이상한 것은 막는다', () => {
  assert.equal(inviteCode(encodeURIComponent('파이썬')), '파이썬');
  assert.equal(inviteCode('파이썬'.normalize('NFD')), '파이썬');
  assert.equal(inviteCode('ab3kq9z'), 'AB3KQ9Z');
  for (const bad of ['', 'A', 'A B', '../ADMIN', '%', 'x'.repeat(21), null]) assert.equal(inviteCode(bad), null);
  assert.equal(inviteCode(invitePath('뽑기').split('/').pop()), '뽑기');
  assert.equal(inviteUrl('https://a.b/', 'AB'), 'https://a.b/invite/AB');
});
test('초대 쪽지와 발자국 이름', () => {
  assert.match(personal('invite-quiz-0123456789').title, /첫 퀴즈/);
  assert.equal(personal('invite-x'), null);
  assert.equal(footprintLabel('coupon', 300).name, '초대 선물');
});
