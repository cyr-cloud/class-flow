import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import vm from 'node:vm';

// 앱 코드는 확장자 없이 import 한다. 저장소는 임시 폴더의 파일만 쓴다.
registerHooks({resolve(spec, ctx, next) {
  try { return next(spec, ctx); } catch (e) { if (spec.startsWith('.')) return next(`${spec}.ts`, ctx); throw e; }
}, load(url, ctx, next) {
  // 타입만 가져오는 import가 섞여 있어 타입스크립트로 걷어낸 뒤 읽는다
  if (!/[/]lib[/].*[.]ts$/.test(url)) return next(url, ctx);
  const {outputText} = ts.transpileModule(readFileSync(new URL(url), 'utf8'), {compilerOptions: {module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022}});
  return {format: 'module', source: outputText, shortCircuit: true};
}});
process.env.CLASSFLOW_LOCAL_ONLY = '1';
delete process.env.VERCEL;
process.chdir(mkdtempSync(path.join(os.tmpdir(), 'classflow-live-')));
const {execute, readPublicState, readSession, readPeriods, readMine, isTeacherOf} = await import('../lib/live/server.ts');
const {listBackups} = await import('../lib/live/backups.ts');
const {periodRef} = await import('../lib/live/reward.ts');
const {periodNumber} = await import('../lib/live/periods.ts');

// CLS-137 섹션: 자료를 여러 개 올려 두고 바꿔도 답이 남고 섞이지 않는다
const T = 'teacher-token-0123456789', A = 'r_alice_secret', B = 'r_bob_secret';
const deck = (n) => ({sessionId: 'x', classId: null, source: 'pdf', updatedAt: 1, slides: Array.from({length: n}, (_, i) => ({slideNo: i + 1, title: `장 ${i + 1}`, kind: i === 0 ? 'quiz' : i === 1 ? 'lab' : 'normal', labNo: i === 1 ? 1 : null, boardId: null,
  items: i === 0 ? [{id: 'q1', slideNo: 1, no: 1, question: 'Q', options: ['a', 'b'], answers: [1]}] : []}))});
const load = (id, name, n) => execute(id, T, {action: 'replaceMaterial', deck: deck(n), pdfKey: `https://x/${name}.pdf`, name});
const answer = (id, who, choiceIndex, extra = {}) => execute(id, '', {action: 'respond', itemId: 'q1', responderId: who, choiceIndex, ...extra}, who);
const name = (id, who, n) => execute(id, '', {action: 'identify', responderId: who, name: n}, who);
const score = (s, n) => s.ranking.find(r => r.name === n)?.score ?? 0;

async function lesson(id) {
  await load(id, 'one', 3);
  await name(id, A, '앨리스'); await answer(id, A, 1);
  const s = await execute(id, T, {action: 'addPeriod'});
  return s.session.periods.at(-1).id;
}

test('섹션을 쓰지 않는 수업은 저장된 모양이 그대로다', async () => {
  const s = await load('plain0001', 'one', 3);
  assert.equal(s.session.periods, undefined); assert.equal(s.session.periodId, undefined);
  const saved = JSON.parse(readFileSync('.classflow/session_plain0001.json', 'utf8'));
  assert.ok(!('periods' in saved) && !('switchNo' in saved));
  assert.equal(s.revision, saved.revision);
});

test('준비하는 동안 학생 화면은 그대로이고 목록에도 없다', async () => {
  const id = 'prep00001', p2 = await lesson(id);
  await load(p2, 'two', 5);
  const st = await readPublicState(id, '', A);
  assert.equal(st.session.pdfName, 'one'); assert.equal(st.session.periods.length, 1); assert.equal(st.responses.length, 1);
  assert.equal(await readPublicState(p2, '', A), null);
  await assert.rejects(answer(p2, B, 0, {review: true}));
  const t = await readPublicState(id, T, '');
  assert.deepEqual(t.session.periods.map(p => [p.label, p.name, p.slides, p.opened, p.current]), [['섹션 1', 'one', 3, true, true], ['섹션 2', 'two', 5, false, false]]);
});

test('바꾸면 학생도 따라가고, 답은 섹션마다 따로 남고, 번호는 늘 커진다', async () => {
  const id = 'move00001', p2 = await lesson(id);
  await assert.rejects(execute(id, T, {action: 'openPeriod', periodId: p2}), /자료/);
  await load(p2, 'two', 5);
  const before = await readPublicState(id, '', A);
  await execute(id, T, {action: 'patch', partial: {title: '우리 수업', revealAnswer: true}});
  await execute(id, T, {action: 'openPeriod', periodId: p2});
  const now = await readPublicState(id, '', A);
  assert.ok(now.revision > before.revision);
  assert.equal(now.session.pdfName, 'two'); assert.equal(now.session.title, '우리 수업'); assert.equal(now.session.revealAnswer, false);
  assert.equal(now.responses.length, 0); assert.equal(score(now, '앨리스'), 3);
  await answer(id, A, 0); await answer(id, B, 1); await name(id, B, '밥');
  const back = await execute(id, T, {action: 'openPeriod', periodId: `${id}--own`});
  assert.equal(back.session.pdfName, 'one'); assert.equal(back.responses.length, 1); assert.equal(back.responses[0].choiceIndex, 1);
  assert.equal(score(back, '밥'), 3); assert.equal(score(back, '앨리스'), 1 + 1); // 섹션 1 답 1(정답 숨김 상태) + 섹션 2 답 1
  const again = await execute(id, T, {action: 'openPeriod', periodId: p2});
  assert.equal(again.responses.length, 2); assert.ok(again.revision > back.revision);
});

test('지난 섹션은 복습만 된다', async () => {
  const id = 'past00001', p2 = await lesson(id);
  await load(p2, 'two', 5); await execute(id, T, {action: 'openPeriod', periodId: p2});
  const own = `${id}--own`;
  assert.equal((await readPublicState(own, '', A)).session.pdfName, 'one');
  await assert.rejects(answer(own, B, 1), /진행 중인 섹션/);
  await answer(own, B, 1, {review: true});
  await assert.rejects(execute(own, '', {action: 'react', slideNo: 1, emoji: '👍', senderId: B}, B));
  assert.equal((await readSession(own)).responses.length, 2);
  assert.equal((await readSession(id)).responses.length, 0);
});

test('한꺼번에 답하는 중에 섹션을 바꿔도 답이 사라지지 않는다', async () => {
  const id = 'race00001', p2 = await lesson(id);
  await load(p2, 'two', 5);
  const jobs = Array.from({length: 4}, (_, i) => answer(id, `r_s${i}`, 1));
  const done = await Promise.allSettled([...jobs, execute(id, T, {action: 'openPeriod', periodId: p2})]);
  const ok = done.slice(0, 4).filter(r => r.status === 'fulfilled').length;
  const total = (await readSession(`${id}--own`)).responses.length + (await readSession(p2)).responses.length;
  assert.equal(total, 1 + ok);
});

test('강사만 바꿀 수 있고, 답이 있는 섹션과 진행 중인 섹션은 못 지운다', async () => {
  const id = 'auth00001', p2 = await lesson(id);
  for (const c of [{action: 'addPeriod'}, {action: 'openPeriod', periodId: p2}, {action: 'removePeriod', periodId: p2}]) await assert.rejects(execute(id, 'wrong-token-012345678901', c, A));
  assert.ok(await isTeacherOf(p2, T)); assert.ok(!(await isTeacherOf(p2, 'nope')));
  await assert.rejects(execute(id, T, {action: 'removePeriod', periodId: `${id}--own`}));
  await load(p2, 'two', 5); await execute(id, T, {action: 'openPeriod', periodId: p2});
  await assert.rejects(execute(id, T, {action: 'removePeriod', periodId: p2}), /진행 중/);
  await answer(id, B, 1); await execute(id, T, {action: 'openPeriod', periodId: `${id}--own`});
  await assert.rejects(execute(id, T, {action: 'removePeriod', periodId: p2}), /답이나 결과물/);
  await execute(p2, T, {action: 'backup'});
  await execute(id, T, {action: 'clearStudents'});
  const s = await readPublicState(id, T, '');
  assert.equal(s.responses.length, 0); assert.equal((await readSession(p2)).responses.length, 0); assert.deepEqual(s.ranking, []);
  const left = await execute(id, T, {action: 'removePeriod', periodId: p2});
  assert.equal(left.session.periods.length, 1); assert.equal(await readSession(p2), null);
  assert.deepEqual(await listBackups(p2), []);
  assert.ok(!readdirSync('.classflow').some(f => f.includes(p2.replace(/:/g, '_'))));
  await assert.rejects(execute(`${id}--9nothere`, T, {action: 'patch', partial: {}}));
});

test('내 강의실과 자료 페이지는 연 섹션을 모두 모은다', async () => {
  const id = 'mine00001', p2 = await lesson(id);
  await load(p2, 'two', 5);
  assert.equal((await readPeriods(id)).length, 1);
  await execute(id, T, {action: 'openPeriod', periodId: p2}); await answer(id, A, 0);
  assert.deepEqual((await readPeriods(id)).map(p => p.label), ['섹션 1', '섹션 2']);
  assert.deepEqual((await readMine(id, [A])).quiz, {total: 2, answered: 2, correct: 1});
});

test('발자국 이름은 섹션마다 다르고 DB가 받는 모양이다', () => {
  assert.equal(periodRef('q:q1', 0), 'q:q1'); assert.equal(periodRef('lab:5', 0), 'lab:5');
  assert.equal(periodRef('lab:5', 2), 'lab:2005'); assert.notEqual(periodRef('q:q1', 1), periodRef('q:q1', 2));
  assert.match(periodRef('q:' + 'x'.repeat(40), 9), /^q:[A-Za-z0-9_-]{1,40}$/);
  assert.equal(periodNumber('abc--3ff'), 3); assert.equal(periodNumber('abc--own'), 0); assert.equal(periodNumber(''), 0);
});

test('섹션은 열 개까지', async () => {
  const id = 'many00001'; await lesson(id);
  for (let i = 0; i < 8; i++) await execute(id, T, {action: 'addPeriod'});
  await assert.rejects(execute(id, T, {action: 'addPeriod'}), /10개/);
  assert.equal(new Set((await readPublicState(id, T, '')).session.periods.map(p => periodNumber(p.id))).size, 10);
});
