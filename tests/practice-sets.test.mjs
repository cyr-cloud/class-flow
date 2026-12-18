// 강의별 문제 묶음(PRAC-40, 2026-12-18)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkSets, setRows, setQuery, setPath } from '../lib/practice/setsModel.ts';
import { setRowsAll, subjectState } from '../scripts/check-practice-sets.mjs';

const sets = JSON.parse(readFileSync(new URL('../content/practice/sets.json', import.meta.url), 'utf8')).sets;

test('묶음 파일은 있는 과목·단원·문제만 가리킨다(오류 0)', () => {
  const { errors } = checkSets(sets, setRowsAll(), subjectState);
  assert.deepEqual(errors, []);
});

test('없는 단원·문제·과목은 오류, 준비 중 과목은 경고', () => {
  const rows = [{ id: 'LB-a', subject: 'prompt-design', unit: '① 역할' }];
  const r = checkSets([{ id: 'x1', title: 't', include: [{ subject: 'prompt-design', units: ['없는 단원'], ids: ['LB-zz'] }, { subject: 'nope' }, { subject: 'data' }] }], rows, subjectState);
  assert.equal(r.errors.length, 3);
  assert.equal(r.warnings.length, 1);
});

test('묶음은 단원·문제만 골라 담고, 여러 과목·겹친 문제도 된다(원본 id 그대로)', () => {
  const rows = { a: [{ id: '1', subject: 'a', unit: 'u1' }, { id: '2', subject: 'a', unit: 'u2' }], b: [{ id: '3', subject: 'b', unit: 'v' }] };
  const got = setRows({ id: 's', title: 't', include: [{ subject: 'a', units: ['u2'] }, { subject: 'b' }, { subject: 'a', ids: ['2'] }] }, (s) => rows[s]);
  assert.deepEqual(got.map((x) => x.id), ['2', '3']);
  assert.equal(setPath('w3d1-prompt'), '/practice/set/w3d1-prompt');
  assert.equal(setQuery('w3d1-prompt'), '?set=w3d1-prompt');
  assert.equal(setQuery(null), '');
});

test('3주차 1~4일 묶음이 있고 그날 과목 전체를 담는다', () => {
  for (const [id, subject] of [['w3d1-prompt', 'prompt-design'], ['w3d2-verify', 'verify-output'], ['w3d3-rag', 'rag-basics'], ['w3d4-secure', 'secure-spec']]) {
    const s = sets.find((x) => x.id === id);
    assert.ok(s, id);
    assert.deepEqual(s.include, [{ subject }]);
  }
});

// PRAC-41: 묶음 입구는 바로 보내지 않고 범위 첫 화면을 보여 준다
test('묶음 입구는 범위 첫 화면(단원·문제 수·내 진도·이어서 풀기)을 그린다', () => {
  const page = readFileSync(new URL('../app/practice/set/[set]/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /SetOverview/);
  assert.doesNotMatch(page, /router\.replace|redirect\(/);
  const ui = readFileSync(new URL('../components/practice/SetOverview.tsx', import.meta.url), 'utf8');
  for (const s of ['이어서 풀기', '과목 전체 보기', '이론 읽기', '문제 풀기', '내 진도']) assert.ok(ui.includes(s), s);
  assert.ok(sets.every((s) => s.label && !/새싹/.test(s.label + s.title)), '라벨이 있고 과정명이 없다');
});
