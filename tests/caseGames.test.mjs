import test from 'node:test';
import assert from 'node:assert/strict';
import { canDraw, drop, findMove, flow, judge, matches, newFruit, newPipes, plainWord, press, runBot, secret, shift, strokeStarts, swap, tune, turn } from '../lib/space/caseGames.ts';
import { actScene, newState, sceneView } from '../lib/space/caseEngine.ts';

test('터뜨리기: 처음부터 터져 있지 않고, 알려 준 자리는 정말 터지고, 채운 뒤에도 칸 수가 같다', () => {
  for (let seed = 1; seed < 60; seed++) { let f = newFruit(seed, 7, 7, 6); assert.equal(matches(f.g, 7, 7).size, 0); const [a, b] = findMove(f.g, 7, 7); f = { ...f, g: swap(f.g, a, b) }; const gone = matches(f.g, 7, 7); assert.ok(gone.size >= 3); assert.equal(drop(f, gone, 7, 7, 6).g.length, 49); }
});
test('관 잇기: 바른 판은 모두 이어지고, 섞은 판은 돌려서 되돌릴 수 있고, 처음부터 풀려 있지 않다', () => {
  for (let seed = 1; seed < 60; seed++) { const p = newPipes(seed, 5, 5); assert.equal(flow(p.goal, 5, 5, p.from).size, 25); assert.ok(flow(p.start, 5, 5, p.from).size < 25); p.start.forEach((m, i) => { let v = m, n = 0; while (v !== p.goal[i] && n < 4) { v = turn(v); n++; } assert.equal(v, p.goal[i]); }); }
});
test('한붓그리기: 홀수 점이 셋 이상이면 못 그리는 그림이다', () => {
  assert.deepEqual(strokeStarts(3, [[0, 1], [1, 2]]), [0, 2]); assert.equal(strokeStarts(4, [[0, 1], [0, 2], [0, 3]]), null);
  assert.ok(canDraw([0], 1, [[0, 1]])); assert.ok(!canDraw([0, 1], 0, [[0, 1]]));
});
test('불 끄기 · 숫자 야구 · 암호판 · 소리 · 낱말', () => {
  assert.deepEqual(press(press([1, 0, 0, 1], 0, 2), 0, 2), [1, 0, 0, 1]);
  assert.deepEqual(judge([1, 2, 3], [1, 3, 5]), { hit: 1, near: 1 }); assert.equal(new Set(secret(9, 3, 6)).size, 3);
  assert.equal(shift(shift('LOGIN', 19), -19), 'LOGIN'); assert.equal(tune(5, 4, 6).length, 6); assert.equal(plainWord(' 햄버거 메뉴 '), '햄버거메뉴');
});
test('로봇: 벽에 부딪히면 멈추고, 묶음은 이어서 실행한다', () => {
  assert.ok(runBot(['S.*'], ['P'], ['F', 'F']).ok); const r = runBot(['S#*'], ['F'], []); assert.ok(!r.ok && r.trail.at(-1).hit);
});
test('틀린 코드 고치기: 답과 잘못된 줄은 미리 보내지 않고, 찾은 줄만 고칠 수 있고, 다 고쳐야 끝난다', () => {
  const doc = { stars: 2, start: [], scenes: { f: { bg: '', kind: 'fix', title: '', help: '', lang: '', lines: [['a', '하나'], ['b', '둘'], ['c', '셋']], bugs: [{ line: 1, list: [['x', ''], ['y', '맞다'], ['z', '']], a: 1, hint: '둘째쯤', why: '그래서' }], before: '전', after: '뒤' } } };
  const s = newState(doc), v = () => sceneView('f', doc, s), act = (a) => actScene('f', doc, s, a);
  assert.ok(!/그래서|둘째쯤|뒤|맞다/.test(JSON.stringify(v()))); assert.equal(act({ do: 'end' }), null); assert.equal(act({ do: 'fix', line: 1, pick: 1 }), null);
  assert.equal(act({ do: 'find', line: 0 }).ok, false); assert.equal(act({ do: 'find', line: 9 }), null); assert.equal(s.miss, 1);
  assert.ok(act({ do: 'find', line: 1 }).ok); assert.equal(v().open[0].line, 1); assert.equal(act({ do: 'fix', line: 1, pick: 0 }).ok, false);
  act({ do: 'hint' }); assert.equal(v().hint, '둘째쯤'); assert.equal(s.hint, 1);
  assert.ok(act({ do: 'fix', line: 1, pick: 1 }).ok); assert.ok(v().full); assert.equal(v().lines[1].code, 'y'); assert.equal(v().result, '뒤'); assert.ok(act({ do: 'end' }).end);
});
test('낱말 게임: 답은 맞히기 전에 화면에 가지 않고, 다 풀기 전에는 끝나지 않고, 틀려도 세지 않는다', () => {
  const base = { bg: '', title: '', help: '' }, doc = { start: [], scenes: {
    c: { ...base, kind: 'cross', w: 2, h: 1, words: [{ x: 0, y: 0, down: false, answer: '쿠키', clue: '과자' }] },
    q: { ...base, kind: 'cipher', items: [{ word: 'DENY', by: 3, tip: '막기' }] },
    l: { ...base, kind: 'links', seed: 3, groups: [{ name: '비밀이름', words: ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ'] }] } } };
  const s = newState(doc), see = (k) => JSON.stringify(sceneView(k, doc, s));
  assert.ok(!see('c').includes('쿠키')); assert.ok(!see('q').includes('DENY')); assert.ok(!see('l').includes('비밀이름'));
  for (const k of ['c', 'q', 'l']) assert.equal(actScene(k, doc, s, { do: 'end' }), null);
  assert.equal(actScene('c', doc, s, { do: 'word', i: 0, answer: '과자' }).ok, false); assert.equal(actScene('c', doc, s, { do: 'word', i: 9, answer: '쿠키' }), null);
  assert.ok(actScene('c', doc, s, { do: 'word', i: 0, answer: '쿠 키' }).full); assert.ok(actScene('q', doc, s, { do: 'word', i: 0, answer: 'deny' }).ok); assert.ok(actScene('l', doc, s, { do: 'group', pick: ['ㄹ', 'ㄷ', 'ㄴ', 'ㄱ'] }).full);
  assert.ok(see('c').includes('쿠키')); assert.equal(s.miss, 0); for (const k of ['c', 'q', 'l']) assert.ok(actScene(k, doc, s, { do: 'end' }).end);
});
