// PRAC-48 코드 고치기 문제(읽고 고치기, 깨진 것 고치기, 하나 덧붙이기): 데이터 모양과 숨김, 정답이 화면으로 가지 않는지 확인한다(파이썬 실행 없음).
// 출력 예시가 정답 코드의 실제 출력인지와 처음 코드 그대로는 통과하지 않는지는 scripts/build-practice-fix.mjs --check가 Pyodide로 돌려 본다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { PRACTICE_SUBJECTS, FIX_MODES, isBankId, isDraftSubject, isOpenBankKind, isSingleKind, kindName, bankSubject } from '../lib/practice/tree.ts';
import { rewardKind, baseStages } from '../lib/practice/reward.ts';
import { normalizeOutput } from '../lib/practice/grade.ts';

const read = (p) => JSON.parse(readFileSync(new URL(`../content/practice/${p}`, import.meta.url), 'utf8'));
const items = read('fix.json').items;

test('시범 문제는 유형마다 3개씩 9개이고 숨김 과목에만 들어 있다', () => {
  assert.equal(items.length, 9);
  for (const m of Object.keys(FIX_MODES)) assert.equal(items.filter((i) => i.mode === m).length, 3, m);
  for (const i of items) {
    assert.equal(i.subject, 'python-fix');
    assert.ok(isBankId(i.id) && i.kind === 'fix' && i.origin === '자체 제작', i.id);
    assert.ok(i.unit && i.title && i.problem && i.answer && Number.isInteger(i.level), i.id);
  }
  assert.ok(bankSubject('python-fix') && isDraftSubject('python-fix'), '강사 확인 전에는 운영에서 숨긴다');
  assert.equal(PRACTICE_SUBJECTS.find((s) => s.id === 'python')?.kind, 'python', '기존 파이썬 기초 과목은 그대로');
});

test('문제 id는 다른 문제 파일과 겹치지 않는다', () => {
  const others = new Set([...read('bank.json').items, ...read('cert.json').items, ...read('course.json').items].map((i) => i.id));
  const seen = new Set();
  for (const i of items) { assert.ok(!others.has(i.id) && !seen.has(i.id), i.id); seen.add(i.id); }
});

test('처음 코드는 정답 코드와 다르고, 출력 예시와 해설이 있으며 input()을 쓰지 않는다', () => {
  for (const i of items) {
    const { starter, solution, expected } = i.fix;
    assert.ok(starter && solution && expected, i.id);
    assert.notEqual(normalizeOutput(starter), normalizeOutput(solution), i.id);
    assert.doesNotMatch(starter + solution, /\binput\s*\(/, i.id);
    assert.ok(i.answer.split('\n').length <= 2, `${i.id}: 해설은 한두 줄`);
  }
});

test('화면 글에 가운뎃점, 쓰지 않는 낱말, 이모지, 과정 표현이 없다', () => {
  const names = Object.values(FIX_MODES).flatMap((m) => [m.name, m.sticker, m.guide]).join('\n');
  for (const t of [names, ...items.map((i) => [i.unit, i.title, i.problem, i.answer, i.fix.starter, i.fix.solution].join('\n'))]) {
    assert.doesNotMatch(t, /\u00b7|견주|갈래|까닭|단추/);
    assert.doesNotMatch(t, /[\u{1F000}-\u{1FAFF}]/u);
    assert.doesNotMatch(t, /새싹|주차|일차|수업|교안|강의/);
  }
});

test('종류는 열려 있고 단계가 하나이며, 발자국은 DB 변경 없이 1단계 output 키(2개)로 센다', () => {
  assert.ok(isOpenBankKind('fix') && isSingleKind('fix'));
  assert.deepEqual([kindName('fix', 'edit'), kindName('fix', 'bug'), kindName('fix', 'add')], ['수정형', '버그형', '추가형']);
  assert.deepEqual(baseStages(rewardKind('fix')), [{ stage: 1, base: 2 }]);
  const keys = readFileSync(new URL('../scripts/sync-practice-keys.mjs', import.meta.url), 'utf8');
  assert.match(keys, /read\('fix\.json'\)[^\n]*rows\.push\(\[it\.id, 1, 'output', it\.fix\.expected\]\)/);
});

test('정답 코드와 해설은 화면으로 보내는 문항에 없고 서버 전용 폴더에만 있다', () => {
  const bankTs = readFileSync(new URL('../lib/practice/bank.ts', import.meta.url), 'utf8');
  const sent = bankTs.slice(bankTs.indexOf('export function bankItem'), bankTs.indexOf('export type BankReveal'));
  assert.match(sent, /fix: \{ starter: fix\.starter, expected: fix\.expected \}/);
  assert.doesNotMatch(sent, /solution|r\.answer/);
  assert.ok(!existsSync(new URL('../public/fix.json', import.meta.url)));
});
