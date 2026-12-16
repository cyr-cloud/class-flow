import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// GAME-203: 마을 훈련장에서 틀리거나 정답을 본 훈련 문제도 배움 오솔길과 같은 오답 노트(practice_mistake_note)에 남는다
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('훈련장 채점·정답 보기도 오답 기록을 남긴다(오솔길과 같은 함수·같은 규칙)', () => {
  const route = read('../app/api/space/[action]/route.ts');
  const train = route.slice(route.indexOf("if (action === 'train')"), route.indexOf("const train = await readTrain();"));
  assert.match(train, /revealTrain\(problem, stage\);\s*if \(!\('error' in r\)\) await noteMistake\(problem, stage, 'reveal'\)/);
  assert.match(train, /await noteMistake\(problem, stage, r\.correct \? 'right' : 'wrong'\)/);
  const practice = read('../app/api/practice/route.ts');
  assert.match(practice, /noteMistake\(problem, stage, r\.correct \? 'right' : 'wrong'\)/); // 같은 규칙
});

test('오답 노트의 훈련 문제는 오솔길 훈련 문제 화면으로 열린다', () => {
  const note = read('../lib/practice/mistakeNote.ts');
  assert.match(note, /href: practicePath\(p\.category, p\.id\)/);
});
