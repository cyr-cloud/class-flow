import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { categoryOfChapter, isLibraryId, isTrainId, PRACTICE_CATEGORIES } from '../lib/practice/categories.ts';
import { normalizeOutput, outputMatches, wrongBlanks } from '../lib/practice/grade.ts';
import { splitBlanks } from '../lib/space/trainRules.ts';

// PRAC-01 문제 풀이 탭 (2026-12-13 사용자 「지금 파이썬 훈련소처럼 빈칸 채우기 → 한 문장 채우기 → 전체 문장 채우기 형태로 다 묶어주는 게 좋을 것 같아」)

test('훈련장 장(chapter)을 다섯 카테고리로 묶는다', () => {
  const map = { '1. 출력 print': 'basics', '3. 연산자': 'basics', '4. 문자열': 'collections', '9. 튜플·딕셔너리·집합': 'collections', '6. 조건문 if': 'flow', '8. 반복문 while': 'flow', '10. 함수': 'functions', '11. 클래스와 객체': 'modules', '15. 심화 문법': 'modules' };
  for (const [chapter, id] of Object.entries(map)) assert.equal(categoryOfChapter(chapter), id, chapter);
  assert.equal(categoryOfChapter(null), 'modules');
  assert.deepEqual(PRACTICE_CATEGORIES.map((c) => c.locked), [false, false, false, false, false]);
});

test('문제 id 형식', () => {
  assert.ok(isLibraryId('PB-001') && !isLibraryId('PB-1') && !isLibraryId('TR-101'));
  assert.ok(isTrainId('TR-101') && !isTrainId('PB-001'));
});

test('빈칸은 앞뒤 공백만 무시하고 틀린 번호를 돌려준다', () => {
  assert.deepEqual(wrongBlanks([' for ', 'in'], ['for', 'in']), []);
  assert.deepEqual(wrongBlanks(['for', 'In', ''], ['for', 'in', 'range']), [2, 3]);
});

test('출력은 줄바꿈·줄 끝 공백·마지막 빈 줄을 보지 않는다', () => {
  assert.equal(normalizeOutput('a  \r\nb\n\n'), 'a\nb');
  assert.ok(outputMatches('Vlog\n제주도\n', 'Vlog\n제주도'));
  assert.ok(!outputMatches('Vlo\n제주도', 'Vlog\n제주도'));
  assert.ok(!outputMatches(' Vlog', 'Vlog')); // 줄 앞 공백은 본다
});

test('자료실 3단계 문제 파일: 정답이 빈칸·한 줄과 맞고, 링크·그림이 없다', () => {
  const { problems } = JSON.parse(readFileSync(new URL('../content/practice/python-basics.json', import.meta.url), 'utf8'));
  assert.ok(problems.length >= 50);
  for (const p of problems) {
    const parts = splitBlanks(p.blankCode);
    const filled = parts.map((x) => (typeof x === 'number' ? p.blanks[x - 1] : x)).join('');
    assert.equal(filled, p.solution, `${p.id} 빈칸`);
    assert.ok(p.blanks.length >= 2 && p.blanks.length <= 4, `${p.id} 빈칸 수`);
    assert.equal((p.lineCode.match(/# ✏️/g) ?? []).length, 1, `${p.id} 한 줄 표시`);
    assert.ok(p.expected.length > 0 && p.locked === false && p.origin === '자체 제작');
    assert.ok(!/notion|!\[|https?:\/\/(?!romanceplanet)/i.test(p.story), `${p.id} 링크·그림`);
  }
});
