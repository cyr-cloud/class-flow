import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FORMATS } from '../scripts/practice-course/formats.mjs';

// PRAC-42: 순서 놓기 · 짝맞추기 · 나눠 담기 · OX · 틀린 줄 찾기
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const items = JSON.parse(read('content/practice/course.json')).items;
const of = (k) => items.filter((i) => i.kind === k);
const src = Object.values(FORMATS);

test('고르기가 전체의 3분의 1을 넘지 않고, 과목마다 새 형식이 네 가지 이상 있다', () => {
  assert.ok(of('pick').length / items.length <= 1 / 3, `${of('pick').length}/${items.length}`);
  for (const s of new Set(items.map((i) => i.subject))) assert.ok(new Set(items.filter((i) => i.subject === s && ['order', 'match', 'spot'].includes(i.kind)).map((i) => i.mode ?? i.kind)).size >= 4, s);
});
test('순서 놓기: 섞여서 나오고, 정답대로 놓으면 원본 순서가 된다', () => {
  assert.ok(of('order').length >= 8);
  for (const i of of('order')) {
    assert.deepEqual([...i.correct].sort((a, b) => a - b), i.cards.map((_, k) => k), i.title);
    assert.notDeepEqual(i.correct, i.cards.map((_, k) => k), `${i.title}: 처음부터 정답 순서`);
    const placed = i.correct.map((c) => i.cards[c]);
    assert.ok(src.some((f) => f.kind === 'order' && JSON.stringify(f.cards) === JSON.stringify(placed)), i.title);
  }
});
test('짝맞추기·나눠 담기·OX: 섞은 뒤에도 짝이 원본과 같고 빈 칸이 없다', () => {
  for (const i of of('match')) {
    const f = src.find((x) => x.kind === 'match' && JSON.stringify(x.left) === JSON.stringify(i.left));
    assert.ok(f, i.title);
    i.correct.forEach((c, k) => assert.equal(i.right[c], f.right[f.pairs[k]], i.title));
    assert.equal(new Set(i.correct).size, i.right.length, `${i.title}: 비는 칸`);
    if (i.mode === 'pair') assert.notDeepEqual(i.correct, i.left.map((_, k) => k), `${i.title}: 짝이 줄 순서 그대로`);
    if (i.mode === 'ox') assert.deepEqual(i.right, ['O', 'X']);
  }
});
test('짝·칸·순서 문제는 안내(hint)와 해설이 있고, 옛 고르기 안내가 남지 않는다', () => {
  for (const i of [...of('order'), ...of('match'), ...of('spot')]) {
    assert.ok(i.hint && i.answer.startsWith('정답: **'), i.title);
    assert.ok(!i.options && !i.why, i.title);
    assert.ok(!/보기 중 \*\*하나\*\*|아래 보기 중/.test(JSON.stringify(i.sections)), i.title);
    assert.ok(i.sections.howto && i.sections.story && i.sections.concept, i.title);
  }
});
test('새 형식의 정답은 화면으로 보내지 않고, DB 키는 있는 채점(fill·pick)을 쓴다', () => {
  const bank = read('lib/practice/bank.ts');
  const sent = bank.slice(bank.indexOf('export function bankItem'), bank.indexOf('export type BankReveal'));
  assert.ok(!/r\.correct(?!\)|\.length)/.test(sent), '정답 번호가 문항에 들어가면 안 된다');
  const sync = read('scripts/sync-practice-keys.mjs');
  assert.match(sync, /'spot'\) rows\.push\(\[it\.id, 1, 'pick', it\.correct\]\)/);
  assert.match(sync, /it\.correct\.map\(\(c\) => \[String\(c\)\]\)/);
});
test('단원 안에서는 쉬운 문제부터 어려운 문제로만 올라간다', () => {
  items.forEach((i, k) => {
    const p = items[k - 1];
    if (p && p.subject === i.subject && p.unit === i.unit) assert.ok(i.level >= p.level, `${i.unit}: 「${p.title}」(${p.level}) 다음 「${i.title}」(${i.level})`);
  });
});
