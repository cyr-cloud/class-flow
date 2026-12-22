// CLS-94(2026-12-18): 강사 화면·전체화면 이동 줄에 처음·끝 버튼
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('강사 화면 이동 줄과 전체화면 조작 바에 처음·끝이 있고, 장을 1·마지막으로 보낸다', () => {
  const t = read('components/TeacherView.tsx');
  assert.match(t, /const jumpEdge = useCallback/);
  assert.match(t, /to === "first" \? 1 : state\.totalSlides/);
  // CLS-99(2026-12-22): 강사 화면 이동 줄은 학생 혼자 넘겨 보기와 같은 ReviewNav(처음 · ← 이전 · 장 목록 · 다음 → · 끝)
  assert.match(t, /<ReviewNav/);
  assert.match(t, /first: state\.currentSlide > 1/);
  assert.match(t, /last: !!state\.totalSlides && state\.currentSlide < state\.totalSlides/);
  const n = read('components/lecture/ReviewNav.tsx');
  assert.match(n, /onJump\(1\)/);
  assert.match(n, /onJump\(total \|\| 1\)/);
  assert.match(t, /onFirst=\{\(\) => jumpEdge\("first"\)\}/);
  const p = read('components/lecture/PresentView.tsx');
  assert.match(p, /onFirst && \(/);
  assert.match(p, /onLast && \(/);
});
