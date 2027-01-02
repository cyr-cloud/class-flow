// PRAC-48 코드 고치기 문제(읽고 고치기, 깨진 것 고치기, 하나 덧붙이기): 데이터 모양과 숨김, 정답이 화면으로 가지 않는지 확인한다(파이썬 실행 없음).
// 출력 예시가 정답 코드의 실제 출력인지와 처음 코드 그대로는 통과하지 않는지는 scripts/build-practice-fix.mjs --check가 Pyodide로 돌려 본다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { PRACTICE_SUBJECTS, FIX_MODES, isBankId, isOpenBankKind, isSingleKind, kindName, bankSubject } from '../lib/practice/tree.ts';
import { categoryOfChapter, weaveFix } from '../lib/practice/categories.ts';
import { rewardKind, baseStages, rewardOf, leftOf } from '../lib/practice/reward.ts';
import { normalizeOutput } from '../lib/practice/grade.ts';

const read = (p) => JSON.parse(readFileSync(new URL(`../content/practice/${p}`, import.meta.url), 'utf8'));
const fixJson = read('fix.json');
const items = fixJson.items;

test('문제는 유형마다 3개씩 9개이고 파이썬 기초의 훈련장 1~3장에 붙는다', () => {
  assert.equal(items.length, 9);
  for (const m of Object.keys(FIX_MODES)) assert.equal(items.filter((i) => i.mode === m).length, 3, m);
  for (const i of items) {
    assert.equal(i.subject, 'python');
    assert.ok(isBankId(i.id) && i.kind === 'fix' && i.origin === '자체 제작', i.id);
    assert.ok(i.unit && i.title && i.problem && i.answer && Number.isInteger(i.level), i.id);
    assert.equal(categoryOfChapter(i.unit), 'basics', i.id);
  }
  // 장마다 읽고 고치기 → 깨진 것 고치기 → 하나 덧붙이기(한 사건의 시작, 위기, 해결)
  assert.deepEqual([...new Set(items.map((i) => i.unit))], ['1. 출력 print', '2. 변수와 자료형', '3. 연산자']);
  for (let k = 0; k < 9; k += 3) assert.deepEqual(items.slice(k, k + 3).map((i) => i.mode), ['edit', 'bug', 'add']);
  assert.ok(!PRACTICE_SUBJECTS.some((s) => s.id === 'python-fix') && !bankSubject('python'), '과목을 따로 두지 않고, 문제은행 주소로도 열리지 않는다');
  assert.equal(PRACTICE_SUBJECTS.find((s) => s.id === 'python')?.kind, 'python', '기존 파이썬 기초 과목은 그대로');
});

test('강사 확인 전에는 운영에서 숨기고, 공개는 플래그 하나로 켠다', () => {
  assert.equal(fixJson.open, false, '공개하려면 scripts/practice-fix/python-first.mjs의 COURSE.open을 true로');
  const bankTs = readFileSync(new URL('../lib/practice/bank.ts', import.meta.url), 'utf8');
  assert.match(bankTs, /export const PY_FIX_OPEN = FIX\.open === true \|\| showDrafts;/);
  assert.match(bankTs, /PY_FIX_OPEN \? FIX\.items : FIX\.items\.filter\(\(r\) => r\.subject !== PY_FIX_SUBJECT\)/);
  // 숨긴 동안에는 정답 키도 DB에 넣지 않는다(발자국 없음)
  const keys = readFileSync(new URL('../scripts/sync-practice-keys.mjs', import.meta.url), 'utf8');
  assert.match(keys, /if \(fix\.open === true\) for \(const it of fix\.items[^\n]*rows\.push\(\[it\.id, 1, 'output', it\.fix\.expected\]\)/);
});

test('같은 장의 따라 치기 문제 바로 뒤에 끼워진다', () => {
  const T = (id, chapter) => ({ id, chapter });
  const train = [T('TR-101', '1. 출력 print'), T('TR-102', '1. 출력 print'), T('TR-109', '2. 변수와 자료형'), T('TR-120', '4. 문자열')];
  const fix = [T('F1', '1. 출력 print'), T('F2', '1. 출력 print'), T('F3', '2. 변수와 자료형'), T('F4', '3. 연산자')];
  assert.deepEqual(weaveFix(train, fix).map((x) => x.id), ['TR-101', 'TR-102', 'F1', 'F2', 'TR-109', 'F3', 'TR-120', 'F4']);
  assert.deepEqual(weaveFix(train, []), train);
  assert.deepEqual(weaveFix([], fix).map((x) => x.id), ['F1', 'F2', 'F3', 'F4']);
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

test('종류는 열려 있고 단계가 하나이며, 발자국은 1단계 output 키(2개)로 센다', () => {
  assert.ok(isOpenBankKind('fix') && isSingleKind('fix'));
  assert.deepEqual([kindName('fix', 'edit'), kindName('fix', 'bug'), kindName('fix', 'add')], ['수정형', '버그형', '추가형']);
  assert.deepEqual(baseStages(rewardKind('fix')), [{ stage: 1, base: 2 }]);
});

test('중세 캐릭터 2배: SQL을 적용하기 전에는 1배로, 적용한 뒤에만 2배로 보여 준다', () => {
  const knight = { today: 0, cap: 1000, bonus: true }, other = { today: 0, cap: 1000, bonus: false };
  assert.equal(fixJson.bonus, false, 'SQL 20270103을 DB에 적용한 뒤에만 true로 바꾼다');
  assert.equal(rewardOf('write', undefined, knight, false).total, 2, '적용 전: 중세 캐릭터여도 2개');
  assert.equal(rewardOf('write', undefined, knight, true).total, 4, '적용 뒤: 중세 캐릭터는 4개');
  assert.equal(rewardOf('write', undefined, other, true).total, 2, '다른 캐릭터는 그대로 2개');
  assert.deepEqual(leftOf('write', { 1: 'got' }, knight, true), { left: 0, total: 4 });
  // DB 함수는 「1단계가 output」인 키로 코드 고치기를 알아본다. 다른 문제 종류가 그 모양의 키를 만들면 안 된다
  const keys = readFileSync(new URL('../scripts/sync-practice-keys.mjs', import.meta.url), 'utf8');
  assert.equal([...keys.matchAll(/rows\.push\((?:\[[^\]]*\], )*\[[^\]]*, 1, 'output'/g)].length, 1);
  const sql = readFileSync(new URL('../docs/sql/20270103_practice_fix_bonus.sql', import.meta.url), 'utf8');
  assert.match(sql, /case when bonus and k\.kind = 'output' and p_stage = 1 then 2 else 1 end/);
  assert.doesNotMatch(sql, /alter table|create table|drop /i, '표는 바꾸지 않는다');
  assert.ok(existsSync(new URL('../docs/sql/20270103_practice_fix_bonus.rollback.sql', import.meta.url)));
});

test('정답 코드와 해설은 화면으로 보내는 문항에 없고 서버 전용 폴더에만 있다', () => {
  const bankTs = readFileSync(new URL('../lib/practice/bank.ts', import.meta.url), 'utf8');
  const sent = bankTs.slice(bankTs.indexOf('export function bankItem'), bankTs.indexOf('export type BankReveal'));
  assert.match(sent, /fix: \{ starter: fix\.starter, expected: fix\.expected \}/);
  assert.doesNotMatch(sent, /solution|r\.answer/);
  assert.ok(!existsSync(new URL('../public/fix.json', import.meta.url)));
});
