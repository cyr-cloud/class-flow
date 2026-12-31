import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EXTRA } from '../scripts/practice-course/extra.mjs';
import { AFTER, FORMATS, SAME_THEORY } from '../scripts/practice-course/formats.mjs';

// PRAC-42: 순서 놓기 · 짝맞추기 · 나눠 담기 · OX · 틀린 줄 찾기
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const items = JSON.parse(read('content/practice/course.json')).items;
const of = (k) => items.filter((i) => i.kind === k);
// 새 과목은 처음부터 여러 형식으로 쓴다(FORMATS로 바꾸지 않음) — 원본도 함께 비교한다
const DIRECT = [];
for (const s of ['doc-data', 'doc-judge', 'doc-errors', 'test-data', 'agent-basics', 'agent-memory', 'agent-safety', 'agent-ops']) DIRECT.push(...(await import(`../scripts/practice-course/${s}.mjs`)).ITEMS);
const src = [...Object.values(FORMATS), ...DIRECT];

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
test('배우는 순서가 먼저, 같은 이론 문제는 이어서 쉬운 것부터 나온다', async () => {
  const at = new Map(); // 문제 키 → 전체 순서
  const src = [];
  for (const s of ['prompt-design', 'verify-output', 'rag-basics', 'secure-spec']) {
    const { ITEMS } = await import(`../scripts/practice-course/${s}.mjs`);
    for (const it of EXTRA[s]) at.set(it.key, items.findIndex((i) => i.subject === s && i.title === it.title));
    for (const it of ITEMS) { src.push(it.key); at.set(it.key, items.findIndex((i) => i.subject === s && i.title === it.title)); }
  }
  for (const g of SAME_THEORY) g.slice(1).forEach((k, n) => {
    assert.equal(at.get(k), at.get(g[n]) + 1, `${g[n]} 바로 뒤에 ${k}`);
    assert.ok(items[at.get(k)].level >= items[at.get(g[n])].level, `${k}: 같은 이론인데 난이도가 내려가요`);
  });
  // 붙인 문제를 빼면 나머지는 이론 쪽 순서(원래 파일 순서) 그대로다
  const moved = new Set(AFTER.map((x) => x[1]));
  const rest = src.filter((k) => !moved.has(k)).map((k) => at.get(k));
  assert.deepEqual(rest, [...rest].sort((a, b) => a - b));
});
test('직접 쓰는 용어 문제(PRAC-43): 앞 문제와 같은 단원 바로 뒤, 난이도는 내려가지 않고 문제 글에 답이 없다', () => {
  for (const [s, list] of Object.entries(EXTRA)) for (const x of list) {
    const k = items.findIndex((i) => i.subject === s && i.title === x.title), i = items[k], p = items[k - 1];
    assert.ok(i && p.unit === i.unit && i.level >= p.level, x.key);
    assert.equal(i.sections.image.src, p.sections.image.src, x.key);
    const shown = JSON.stringify([i.title, i.sections, i.fill, i.label]).toLowerCase();
    if (x.blanks[0][0].length > 1) assert.ok(!shown.includes(x.blanks[0][0].toLowerCase()), `${x.key}: 답이 보여요`);
  }
});
test('낱말 보기(PRAC-44): 넷 가운데 하나만 정답, 숫자 답에는 없고, 정답 자리가 치우치지 않는다', () => {
  const norm = (x) => x.replace(/\s+/g, '').toLowerCase(), at = [0, 0, 0, 0];
  const list = items.filter((i) => i.words);
  assert.ok(list.length >= 60);
  for (const i of list) {
    const ok = i.words.map((w) => i.blanks[0].some((b) => norm(b) === norm(w)));
    assert.equal(ok.filter(Boolean).length, 1, i.title);
    assert.ok(i.words.length === 4 && i.blanks.length === 1 && !/^[\d.]+$/.test(i.blanks[0][0]), i.title);
    at[ok.indexOf(true)]++;
  }
  assert.ok(Math.max(...at) <= list.length * 0.4, String(at));
});
