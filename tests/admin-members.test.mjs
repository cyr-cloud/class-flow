import {test} from 'node:test';
import assert from 'node:assert/strict';
import {memberLink, memberSort} from '../lib/admin/members.ts';

test('가입자 정렬: 아는 값만 받고, 모르면 예전 순서(recent)', () => {
  for (const s of ['posts', 'level', 'characters', 'footprints', 'recent']) assert.equal(memberSort(s), s);
  for (const s of [undefined, '', 'xp; drop', ['level']]) assert.equal(memberSort(s), 'recent');
});

test('가입자 정렬: 주소에 정렬이 남아 쪽·검색·보기를 바꿔도 유지된다', () => {
  assert.equal(memberLink('', 1), '/admin/members');
  assert.equal(memberLink('', 1, 'all', 'recent'), '/admin/members');
  assert.equal(memberLink('', 2, 'all', 'level'), '/admin/members?sort=level&page=2');
  assert.equal(memberLink('유코', 1, 'banned', 'posts'), '/admin/members?q=%EC%9C%A0%EC%BD%94&filter=banned&sort=posts');
});
