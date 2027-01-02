#!/usr/bin/env node
// 강의별 문제 묶음(PRAC-40) 검사: content/practice/sets.json이 있는 과목·단원·문제만 가리키는지.
//   node scripts/check-practice-sets.mjs   → 오류가 있으면 1로 끝난다. 숨김·준비 중 과목은 경고만
// 테스트(tests/practice-sets.test.mjs)도 같은 검사를 돌린다.
import { readFileSync } from 'node:fs';
import { PRACTICE_SUBJECTS } from '../lib/practice/tree.ts';
import { checkSets } from '../lib/practice/setsModel.ts';

const read = (p) => JSON.parse(readFileSync(new URL(`../content/practice/${p}`, import.meta.url), 'utf8'));
const steps = new Set(Object.keys(read('steps.json').items));
const OPEN = ['steps', 'pick', 'fill', 'order', 'match', 'spot', 'fix'];
export const setRowsAll = () => [...read('bank.json').items, ...read('cert.json').items, ...read('course.json').items, ...read('fix.json').items]
  .filter((r) => OPEN.includes(r.kind) || steps.has(r.id))
  .map(({ id, subject, unit }) => ({ id, subject, unit }));
export const subjectState = (id) => {
  const s = PRACTICE_SUBJECTS.find((x) => x.id === id);
  if (!s) return 'missing';
  return s.kind === 'soon' || s.draft ? 'hidden' : 'open';
};

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('check-practice-sets.mjs')) {
  const { errors, warnings } = checkSets(read('sets.json').sets, setRowsAll(), subjectState);
  for (const w of warnings) console.log('경고:', w);
  for (const e of errors) console.log('오류:', e);
  console.log(`묶음 ${read('sets.json').sets.length}개 · 오류 ${errors.length} · 경고 ${warnings.length}`);
  process.exit(errors.length ? 1 : 0);
}
