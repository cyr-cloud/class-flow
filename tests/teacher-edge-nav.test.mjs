// CLS-94(2026-12-18): 강사 화면·전체화면 이동 줄에 처음·끝 버튼
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('강사 화면 이동 줄과 전체화면 조작 바에 처음·끝이 있고, 장을 1·마지막으로 보낸다', () => {
  const t = read('components/TeacherView.tsx');
  assert.match(t, /const jumpEdge = useCallback/);
  assert.match(t, /to === "first" \? 1 : state\.totalSlides/);
  assert.match(t, /jumpEdge\("first"\)\} disabled=\{state\.currentSlide <= 1\}/);
  assert.match(t, /jumpEdge\("last"\)\} disabled=/);
  assert.match(t, /onFirst=\{\(\) => jumpEdge\("first"\)\}/);
  const p = read('components/lecture/PresentView.tsx');
  assert.match(p, /onFirst && \(/);
  assert.match(p, /onLast && \(/);
});
