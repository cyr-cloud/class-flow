import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLabel, checkNote, sameOut } from '../lib/space/trainChecks.ts';

test('GAME-156: each check reads as a hint', () => {
  assert.equal(checkLabel(['k:sep', 2]), 'sep=로 값 사이에 넣을 글자');
  assert.equal(checkLabel(['c:len', 1]), 'len()');
  assert.equal(checkLabel(['m:append', 1]), '.append()');
  assert.equal(checkLabel(['o://', 1]), '몫 연산 //');
  assert.equal(checkLabel(['s:fstring', 1]), 'f-string f"…{변수}…"');
  assert.equal(checkLabel(['e:n', 2]), '문자열 안의 줄바꿈 \\n');
});
test('GAME-156: the note says the output was right when it was', () => {
  const n = checkNote([['k:sep', 2]], true);
  assert.match(n, /^출력은 맞았어요!/);
  assert.match(n, /sep=로 값 사이에 넣을 글자을\(를\) 써서/);
  assert.doesNotMatch(checkNote([['k:end', 1]], false), /맞았어요/);
});
test('GAME-156: output comparison matches the DB grading', () => {
  assert.ok(sameOut('1215-06-15\n06:00\n', '1215-06-15\n06:00'));
  assert.ok(sameOut('a  \r\nb\t\n\n', 'a\nb'));
  assert.ok(!sameOut('a b', 'a  b'));
  assert.ok(!sameOut('06:00', '06 00'));
});
