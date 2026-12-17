import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// PRAC-31: 고르기 문제는 4지 이상, 정답 길이 1.3배 이하, 정답 번호 고르게(한 번호 40% 이하, 3번 연속 없음)
const items = JSON.parse(readFileSync(new URL('../content/practice/course.json', import.meta.url), 'utf8')).items.filter((i) => i.kind === 'pick');
const len = (s) => s.replace(/[`*\s]/g, '').length;

test('고르기는 모두 보기 4개 이상', () => {
  for (const it of items) assert.ok(it.options.length >= 4, it.title);
});
test('정답 보기가 오답 평균의 1.3배를 넘지 않는다', () => {
  for (const it of items) {
    const wrong = it.options.filter((_, i) => !it.correct.includes(i));
    const r = it.correct.reduce((n, c) => n + len(it.options[c]), 0) / it.correct.length / (wrong.reduce((n, o) => n + len(o), 0) / wrong.length);
    assert.ok(r <= 1.3, `${it.title} ${r.toFixed(2)}`);
  }
});
test('정답 번호가 한쪽에 몰리지 않고, 같은 번호가 3번 연속되지 않는다', () => {
  const pos = items.filter((i) => i.correct.length === 1).map((i) => i.correct[0]);
  for (let n = 0; n < 5; n++) assert.ok(pos.filter((x) => x === n).length / pos.length <= 0.4, `${n + 1}번 쏠림`);
  for (let i = 2; i < pos.length; i++) assert.ok(!(pos[i] === pos[i - 1] && pos[i] === pos[i - 2]), `${i}번째 근처 3연속`);
});
test('해설 첫 줄의 정답 표시가 실제 정답 보기와 같다', () => {
  for (const it of items.filter((i) => i.correct.length === 1)) {
    const c = it.correct[0];
    assert.ok(it.answer.replace(/\\~/g, "~").startsWith(`정답: **${'①②③④⑤'[c]} ${it.options[c]}**`), it.title);
  }
});
test('틀린 보기마다 까닭이 있다', () => {
  for (const it of items.filter((i) => i.correct.length === 1)) it.options.forEach((_, i) => assert.equal(!it.why[i], it.correct.includes(i), it.title));
});
