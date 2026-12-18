// 파이썬 기초 장 이론 쪽(PRAC-38) · 빅분기 실기 단원 이론 쪽(PRAC-39), 2026-12-18
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { categoryOfChapter, pyTheoryPath } from '../lib/practice/categories.ts';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const CHAPTERS = ['1. 출력 print', '2. 변수와 자료형', '3. 연산자', '4. 문자열', '5. 리스트', '6. 조건문 if', '7. 반복문 for', '8. 반복문 while',
  '9. 튜플·딕셔너리·집합', '10. 함수', '11. 클래스와 객체', '12. 상속', '13. 예외 처리', '14. 모듈과 라이브러리', '15. 심화 문법'];

test('파이썬 기초 15개 장마다 이론 쪽이 하나씩 있다(장 이름은 훈련장 문제와 글자까지 같다)', () => {
  const { theory } = JSON.parse(read('../content/practice/py-theory.json'));
  assert.deepEqual(theory.map((t) => t.chapter), CHAPTERS);
  for (const [i, t] of theory.entries()) {
    assert.equal(t.n, i + 1);
    assert.ok(t.title.length > 3 && t.body.length > 600, t.chapter);
    assert.ok(/이 단원에서 배우는 것/.test(t.body) && /흔한 실수/.test(t.body), t.chapter);
    assert.ok(!EMOJI.test(t.title + t.body), `이모지 없음: ${t.chapter}`);
    assert.ok(!/새싹|중세|기사단/.test(t.body), `과정명·훈련장 이야기 설정을 옮기지 않는다: ${t.chapter}`);
  }
  assert.equal(pyTheoryPath(categoryOfChapter('6. 조건문 if'), 6), '/practice/flow/theory/6');
});

test('빅분기 실기 세 단원(작업형 제1·2·3유형)마다 이론 쪽이 있다', () => {
  const { theory } = JSON.parse(read('../content/practice/cert-theory.json'));
  const units = [...new Set(JSON.parse(read('../content/practice/cert.json')).items.filter((i) => i.subject === 'bigdata-practical').map((i) => i.unit))];
  const mine = theory.filter((t) => t.subject === 'bigdata-practical');
  assert.deepEqual(mine.map((t) => t.unit), units);
  assert.deepEqual(mine.map((t) => t.n), [1, 2, 3]);
  for (const t of mine) assert.ok(t.body.length > 1000 && !EMOJI.test(t.title + t.body), t.unit);
  assert.match(read('../lib/practice/bank.ts'), /cert-theory\.json/);
});

test('파이썬 이론 쪽은 배움 오솔길 화면에서만 쓴다(마을 훈련장 화면·DB는 그대로)', () => {
  assert.doesNotMatch(read('../components/space/TrainRoom.tsx'), /pyTheory|py-theory/);
  const resume = read('../components/practice/PracticeResume.tsx');
  // 그 장을 한 단계라도 풀었으면(마을 훈련장 기록 포함) 이론 쪽으로 보내지 않는다
  assert.match(resume, /doneOf\(x\)\.length > 0/);
  assert.match(resume, /!started && !read\.has/);
  assert.match(read('../components/practice/PracticeNav.tsx'), /theoryOf\(g\)/);
});
