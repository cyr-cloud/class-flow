import test from 'node:test';
import assert from 'node:assert/strict';
import { namesItself, splitGuide } from '../lib/course/guideParts.ts';

test('글과 접는 칸을 순서대로 나눈다', () => {
  assert.deepEqual(splitGuide('앞\n\n<details>\n<summary>안 될 때</summary>\n\n속 글\n\n```text\n</details>\n```\n\n</details>\r\n\n뒤'), [
    { kind: 'text', md: '앞' }, { kind: 'fold', title: '안 될 때', md: '속 글\n\n```text\n</details>\n```' }, { kind: 'text', md: '뒤' },
  ]);
});
test('코드 칸 안의 접는 칸, 닫지 않은 접는 칸은 글자로 둔다', () => {
  const code = '```\n<details>\n<summary>x</summary>\n</details>\n```';
  assert.deepEqual(splitGuide(code), [{ kind: 'text', md: code }]);
  const open = '<details>\n<summary>x</summary>\n글';
  assert.deepEqual(splitGuide(open), [{ kind: 'text', md: open }]);
  assert.deepEqual(splitGuide('  \n'), []);
});
test('긴 울타리 안의 짧은 울타리는 닫는 표시가 아니다', () => {
  const md = '````\n```\n<details>\n<summary>x</summary>\n</details>\n````';
  assert.equal(splitGuide(md).length, 1);
});
test('스스로 번호를 말하는 제목', () => {
  assert.equal(namesItself('실습가이드 0: 뮤즈와 첫인사'), true);
  assert.equal(namesItself('실습가이드 모음'), false);
  assert.equal(namesItself('사전질문 Q&A'), true);
  assert.equal(namesItself('참고: 요즘 많이 쓰는 스킬'), true);
});
