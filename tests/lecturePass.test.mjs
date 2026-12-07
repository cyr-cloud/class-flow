import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makePass, checkPass, cleanPassTarget, deckNameOf, passCookieName, PASS_TTL_MS} from '../lib/lecture/pass.ts';
import {lecturePassUrl} from '../lib/lecture/passUrl.ts';

test('pass works only for its deck, secret and time', () => {
  const now = 1_800_000_000_000;
  const pass = makePass('s3cret', 'sesac2-w3d1', now);
  assert.equal(checkPass('s3cret', 'sesac2-w3d1', pass, now + 1000), true);
  assert.equal(checkPass('s3cret', 'other-deck', pass, now + 1000), false); // 다른 교안
  assert.equal(checkPass('other', 'sesac2-w3d1', pass, now + 1000), false); // 다른 열쇠
  assert.equal(checkPass('s3cret', 'sesac2-w3d1', pass, now + PASS_TTL_MS + 1), false); // 만료
  assert.equal(checkPass('s3cret', 'sesac2-w3d1', pass.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')), now), false); // 서명 바꿈
  const [exp, sig] = pass.split('.');
  assert.equal(checkPass('s3cret', 'sesac2-w3d1', `${Number(exp) + 1}.${sig}`, now), false); // 만료 시각 바꿈
  assert.equal(checkPass('s3cret', 'sesac2-w3d1', undefined, now), false);
  assert.equal(checkPass('s3cret', 'sesac2-w3d1', 'garbage', now), false);
});

test('pass targets stay inside one deck folder', () => {
  assert.equal(cleanPassTarget('/lectures/sesac2-w3d1/index.html?live=1'), '/lectures/sesac2-w3d1/index.html?live=1');
  assert.equal(cleanPassTarget('/lectures/sesac2-w3d1/lecture.pdf'), '/lectures/sesac2-w3d1/lecture.pdf');
  assert.equal(cleanPassTarget('/lectures/sesac2-w3d1/assets/a.png'), '/lectures/sesac2-w3d1/assets/a.png');
  assert.equal(cleanPassTarget('/lectures/sesac2-w3d1/../x'), null);
  assert.equal(cleanPassTarget('/lectures/sesac2-w3d1/.env'), null);
  assert.equal(cleanPassTarget('https://evil.example/lectures/a/'), null);
  assert.equal(cleanPassTarget('//evil.example/lectures/a/'), null);
  assert.equal(cleanPassTarget('/lectures/a/index.html?x=1'), null);
  assert.equal(deckNameOf('/lectures/sesac2-w3d1/index.html'), 'sesac2-w3d1');
  assert.equal(deckNameOf('/api/x'), null);
  assert.equal(passCookieName('sesac2-w3d1'), 'cf_lec_sesac2_w3d1');
});

test('lecturePassUrl builds the pass address', () => {
  assert.equal(lecturePassUrl('/lectures/a/index.html?live=1', {code: 'abc'}), '/api/lecture-pass?code=abc&to=%2Flectures%2Fa%2Findex.html%3Flive%3D1');
  assert.equal(lecturePassUrl('/lectures/a/index.html', {course: 'c', day: '2027-01-07', key: null}), '/api/lecture-pass?course=c&day=2027-01-07&to=%2Flectures%2Fa%2Findex.html');
});
