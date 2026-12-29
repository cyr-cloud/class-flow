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
const {execute, readPublicState, readSession, isTeacher} = await import('../lib/live/server.ts');
const {readBackup, listBackups} = await import('../lib/live/backups.ts');
const {computeStudentStats} = await import('../lib/lecture/studentStats.ts');
const {REACTIONS} = await import('../lib/live/reactions.ts');
const {canReadSessionLecture} = await import('../lib/live/lectureAccess.ts');

const TOKEN = 'teacher-token-0123456789';
const A = 'r_alice_secret', B = 'r_bob_secret';
const file = (id) => `.classflow/session_${id}.json`;
const stored = (id) => JSON.parse(readFileSync(file(id), 'utf8'));
const save = (id, change) => { const s = stored(id); change(s); writeFileSync(file(id), JSON.stringify(s)); };
const teacher = (id, command) => execute(id, TOKEN, command);
const student = (id, command) => execute(id, '', command);
// 폴링 기억(0.5초)이 지난 값을 본다
const view = async (id, me = '', token = '') => { await new Promise((r) => setTimeout(r, 520)); return readPublicState(id, token, me); };
const backups = () => (existsSync('.classflow') ? readdirSync('.classflow').filter((f) => f.startsWith('backup_')).length : 0);
let n = 0;

async function lesson() {
  const id = `lesson${++n}`;
  await teacher(id, {action: 'patch', partial: {}});
  const slide = (slideNo, extra) => ({slideNo, title: `s${slideNo}`, kind: 'normal', labNo: null, boardId: null, items: [], ...extra});
  await teacher(id, {action: 'deck', deck: {sessionId: id, classId: null, source: 'md', updatedAt: 1, slides: [
    slide(1, {kind: 'lab', labNo: 1}),
    slide(2, {kind: 'quiz', items: [{id: 'q1', slideNo: 2, no: 1, question: '?', options: ['a', 'b'], answers: []}]}),
    slide(3, {content: {id: 'survey-01', type: 'survey', prompt: '?', display: 'cards', options: [], multiple: false}}),
    slide(4, {content: {id: 'words-001', type: 'wordcloud', prompt: '?'}}),
  ]}});
  return id;
}
const post = (id, ownerId) => student(id, {action: 'addPost', slideNo: 1, authorName: '이름', description: '결과', imageUrl: null, ownerId});

async function fill(id) {
  await post(id, A);
  await student(id, {action: 'likePost', postId: stored(id).posts[0].id, ownerId: A});
  await student(id, {action: 'identify', responderId: A, name: '앨리스'});
  await teacher(id, {action: 'patch', partial: {currentSlide: 2, pdfKey: 'https://x/a.pdf'}});
  await student(id, {action: 'respond', itemId: 'q1', responderId: A, choiceIndex: 0});
  await teacher(id, {action: 'patch', partial: {currentSlide: 3}});
  await student(id, {action: 'surveyRespond', slideId: 'survey-01', responderId: A, text: '익명 의견'});
  await teacher(id, {action: 'patch', partial: {currentSlide: 4}});
  await student(id, {action: 'wordRespond', slideId: 'words-001', responderId: A, word: '단어'});
  await student(id, {action: 'react', slideNo: 4, emoji: REACTIONS[0].emoji, senderId: A});
}

test('raw ids reach only their owner; student pseudonyms cannot link a named post to an anonymous survey', async () => {
  const id = await lesson();
  await fill(id);
  assert.equal((await view(id, B)).reactions.length, 1);
  for (const [me, token] of [['', ''], [B, ''], [B, TOKEN]])
    assert.ok(!JSON.stringify(await view(id, me, token)).includes(A), `${me}/${token}`);
  assert.ok(!JSON.stringify(await student(id, {action: 'identify', responderId: B, name: '밥'})).includes(A));
  assert.ok(!JSON.stringify(await teacher(id, {action: 'patch', partial: {currentSlide: 4}})).includes(A));
  assert.ok(!JSON.stringify(await readSession(id, true)).includes(A));

  const other = await view(id, B);
  assert.equal(other.roster, undefined);
  const ids = [other.posts[0].ownerId, other.posts[0].likes[0], other.responses[0].responderId, other.surveyResponses[0].responderId, other.wordResponses[0].responderId];
  assert.equal(new Set(ids).size, ids.length);

  const own = await view(id, A);
  assert.equal(own.posts[0].ownerId, A);
  assert.deepEqual(own.posts[0].likes, [A]);
  assert.equal(own.responses[0].responderId, A);
  assert.equal(own.surveyResponses[0].responderId, A);
  assert.equal(own.wordResponses[0].responderId, A);
  // 다른 수업에서는 다른 가명
  const id2 = await lesson();
  save(id2, (s) => { s.teacherToken = 'another-teacher-token-xyz'; });
  await post(id2, A);
  assert.notEqual((await view(id2, B)).posts[0].ownerId, other.posts[0].ownerId);
});

test('a copied pseudonym or a seed id cannot delete, overwrite, like or rename', async () => {
  const id = await lesson();
  await fill(id);
  const p = (await view(id, B)).posts[0];
  const teacherPseudo = (await view(id, '', TOKEN)).posts[0].ownerId;
  const before = stored(id);
  for (const fake of [p.ownerId, p.likes[0], teacherPseudo, 'seed', 'demo_minji', undefined]) {
    await assert.rejects(student(id, {action: 'removePost', postId: p.id, ownerId: fake}));
    await assert.rejects(student(id, {action: 'likePost', postId: p.id, ownerId: fake}));
    await assert.rejects(student(id, {action: 'wordRespond', slideId: 'words-001', responderId: fake, word: '도용'}));
    await assert.rejects(student(id, {action: 'identify', responderId: fake, name: '도용'}));
    // 다른 칸에 정상 식별자를 끼워 넣어도 소용없다
    await assert.rejects(student(id, {action: 'removePost', postId: p.id, ownerId: fake, responderId: B}));
  }
  await assert.rejects(student(id, {action: 'removePost', postId: p.id, ownerId: B}), /내가 올린/);
  assert.deepEqual(stored(id), before);
});

test('own edit, like toggle and delete still work and the stored format is unchanged', async () => {
  const id = await lesson();
  await fill(id);
  const postId = stored(id).posts[0].id;
  assert.equal(stored(id).posts[0].ownerId, A);
  await student(id, {action: 'wordRespond', slideId: 'words-001', responderId: A, word: '새말'});
  assert.deepEqual(stored(id).wordResponses.map((r) => r.word), ['새말']);
  await student(id, {action: 'likePost', postId, ownerId: A});
  assert.deepEqual(stored(id).posts[0].likes, []);
  await student(id, {action: 'removePost', postId, ownerId: A});
  assert.equal(stored(id).posts.length, 0);
});

test('teacher reports count the same students; journals saved with raw keys stay editable', async () => {
  const id = await lesson();
  await fill(id);
  await teacher(id, {action: 'patch', partial: {currentSlide: 2}});
  await student(id, {action: 'respond', itemId: 'q1', responderId: B, choiceIndex: 1}); // 이름 없는 학생
  const live = computeStudentStats(await view(id, '', TOKEN)).students;
  const raw = computeStudentStats(stored(id)).students;
  const numbers = (list) => list.map((s) => ({...s, key: 0}));
  assert.deepEqual(numbers(live), numbers(raw));
  // AI 경로(readSession)와 화면의 key가 같다
  assert.deepEqual(computeStudentStats(await readSession(id, true)).students, live);

  const j = {name: '학생 1', summary: 's', strengths: [], watch: [], suggestion: ''};
  save(id, (s) => { s.studentReport = {createdAt: 1, basedOnRevision: 1, overview: '', journals: [{...j, key: `id:${B}`, teacherNote: '메모'}]}; });
  const key = (await view(id, '', TOKEN)).studentReport.journals[0].key;
  assert.ok(live.some((s) => s.key === key));
  await teacher(id, {action: 'updateJournal', key, draft: {...j, summary: '고침', teacherNote: '메모2'}});
  assert.equal(stored(id).studentReport.journals[0].summary, '고침');
  await teacher(id, {action: 'setStudentReport', report: {createdAt: 2, basedOnRevision: 2, overview: '', journals: [{...j, key}]}});
  assert.equal(stored(id).studentReport.journals[0].teacherNote, '메모2');
});

test('students cannot grow backups; teacher deletes still keep the previous state', async () => {
  const id = await lesson();
  await post(id, A);
  await post(id, A);
  const [p1, p2] = stored(id).posts.map((p) => p.id);
  const auto = (at) => save(id, (s) => { s.backupAt = at; });
  auto(0); // 5분 자동 저장 차례여도 틀린 명령은 백업을 만들지 않는다
  const count = backups(), revision = stored(id).revision;
  await student(id, {action: 'removePost', postId: 'none', ownerId: B});
  await assert.rejects(student(id, {action: 'removePost', postId: p1, ownerId: B}));
  assert.equal(stored(id).revision, revision);
  auto(Date.now());
  await student(id, {action: 'removePost', postId: p1, ownerId: A});
  await teacher(id, {action: 'removePost', postId: 'none', ownerId: B});
  assert.equal(backups(), count);

  await teacher(id, {action: 'removePost', postId: p2, ownerId: B});
  assert.equal(backups(), count + 1);
  const last = (await listBackups(id))[0];
  const down = await readBackup(id, last.revision);
  assert.deepEqual(down.state.posts.map((p) => p.id), [p2]); // 지우기 직전
  assert.ok(!JSON.stringify(down).includes(A));
  // 저장소 원본은 복구하면 주인이 이어지도록 그대로
  const original = JSON.parse(readFileSync(`.classflow/backup_${id}_${last.revision}.json`, 'utf8'));
  assert.equal(original.state.posts[0].ownerId, A);
});

test('a failed backup still blocks a teacher reset', async () => {
  const id = await lesson();
  await fill(id);
  writeFileSync(`.classflow/backup-index_${id}.json`, 'broken');
  const before = readFileSync(file(id), 'utf8');
  await assert.rejects(teacher(id, {action: 'reset', itemId: 'q1'}));
  assert.equal(readFileSync(file(id), 'utf8'), before);
});

test('caps: 500 answers per question, 500 likes per post, total size for students only', async () => {
  const id = await lesson();
  await post(id, A);
  const postId = stored(id).posts[0].id;
  await teacher(id, {action: 'patch', partial: {currentSlide: 2}});
  save(id, (s) => {
    s.responses = Array.from({length: 500}, (_, i) => ({itemId: 'q1', responderId: `s${i}`, choiceIndex: 0, choiceIndices: [0], createdAt: 1}));
    s.posts[0].likes = Array.from({length: 500}, (_, i) => `s${i}`);
  });
  await assert.rejects(student(id, {action: 'respond', itemId: 'q1', responderId: 'new', choiceIndex: 0}), /500명/);
  await student(id, {action: 'respond', itemId: 'q1', responderId: 's3', choiceIndex: 1});
  assert.equal(stored(id).responses.length, 500);
  await assert.rejects(student(id, {action: 'likePost', postId, ownerId: 'new'}), /500개/);
  await student(id, {action: 'likePost', postId, ownerId: 's3'});
  assert.equal(stored(id).posts[0].likes.length, 499);

  save(id, (s) => { s.posts.push({...s.posts[0], id: 'big', likes: [], ownerId: B, description: 'x'.repeat(3 * 1024 * 1024)}); });
  await assert.rejects(post(id, A), /가득/);
  await teacher(id, {action: 'patch', partial: {title: '강사는 계속'}});
  await student(id, {action: 'removePost', postId: 'big', ownerId: B});
  await post(id, A);
});

test('patch accepts only known fields of the right type', async () => {
  const id = await lesson();
  await teacher(id, {action: 'patch', partial: {evil: 1, updatedAt: 5, title: ' 제목 ', pdfKey: null, pdfName: 'a.pdf', totalSlides: 4, revealAnswer: true}});
  const {session} = stored(id);
  assert.equal(session.evil, undefined);
  assert.notEqual(session.updatedAt, 5);
  assert.deepEqual([session.title, session.pdfName, session.revealAnswer, session.totalSlides], ['제목', 'a.pdf', true, 4]);
  for (const partial of [null, [], 'x', {revealAnswer: 'yes'}, {pdfKey: 3}, {pdfName: {}}, {activeActivityId: 'a'.repeat(201)}, {currentSlide: '2'}, {totalSlides: -1}, {title: 4}])
    await assert.rejects(teacher(id, {action: 'patch', partial}));
});

test('teacher token comparison', () => {
  assert.ok(isTeacher({teacherToken: TOKEN}, TOKEN));
  for (const [a, b] of [[TOKEN, ''], [TOKEN, 'x'], [TOKEN, `${TOKEN}x`], ['', ''], [undefined, 'undefined']]) assert.ok(!isTeacher({teacherToken: a}, b));
});

test('CLS-61: a pass cannot create a session or accept an arbitrary token', async () => {
  const id = 'pass-unopened';
  assert.equal(await canReadSessionLecture(id, 'test-deck', TOKEN), false);
  assert.equal(await readSession(id), null);
  await teacher(id, {action: 'patch', partial: {}});
  assert.equal(await canReadSessionLecture(id, 'test-deck', ''), false);
  assert.equal(await canReadSessionLecture(id, 'test-deck', 'forged-token-0123456789'), false);
  assert.equal(await canReadSessionLecture(id, 'test-deck', TOKEN), true);
  assert.equal(await canReadSessionLecture(id, '../secret', TOKEN), false);
  assert.equal(await canReadSessionLecture('../bad', 'test-deck', TOKEN), false);
});

test('CLS-61: tokens belong to their own sessions; students only see the attached deck', async () => {
  const id = 'pass-owned';
  const other = 'other-teacher-token-0123456789';
  await execute(id, other, {action: 'patch', partial: {}});
  assert.equal(await canReadSessionLecture(id, 'test-deck', TOKEN), false);
  assert.equal(await canReadSessionLecture(id, 'test-deck', other), true);
  await execute(id, other, {action: 'webDeck', deck: {url: '/lectures/test-deck/', title: 'test', steps: [0]}, titles: ['one'], parts: {}});
  assert.equal(await canReadSessionLecture(id, 'test-deck', ''), true);
  assert.equal(await canReadSessionLecture(id, 'other-deck', ''), false);
  assert.equal(await canReadSessionLecture(id, 'other-deck', TOKEN), false);
  assert.equal(await canReadSessionLecture(id, 'other-deck', other), true);
  await assert.rejects(execute(id, TOKEN, {action: 'patch', partial: {}}));
});

test('CLS-61: pass route reads only the teacher header and still validates target paths', async () => {
  const pass = await import('../lib/lecture/pass.ts');
  const days = await import('../lib/course/days.ts');
  const teacherDeck = await import('../lib/lecture/teacherDeck.ts');
  const source = readFileSync(new URL('../app/api/lecture-pass/route.ts', import.meta.url), 'utf8');
  const code = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
  let gate = {deck: {open: true, why: 'off'}, gate: null};
  const exports = {};
  vm.runInNewContext(code, {exports, Request, Response, Headers, URL, process: {env: {}}, require(name) {
    if (name === '@/lib/live/lectureAccess') return {canReadSessionLecture};
    if (name === '@/lib/lecture/pass') return pass;
    if (name === '@/lib/lecture/teacherDeck') return teacherDeck;
    if (name === '@/lib/course/days') return days;
    if (name === '@/lib/course/dayStore') return {daysForViewer: async () => []};
    if (name === '@/lib/supabase/server') return {createUserClient: async () => ({})};
    if (name === '@/app/courses/data') return {loadCourse: async () => null};
    if (name === '@/lib/course/daySurveyStore') return {dayGate: async () => gate};
    if (name === '@/lib/live/server') return {isTeacherOf: async (_id, token) => token === TOKEN};
    throw new Error(name);
  }});
  const id = 'pass-route-first';
  await teacher(id, {action: 'patch', partial: {}});
  const target = '/lectures/test-deck/index.html';
  const url = `http://localhost/api/lecture-pass?code=${id}&to=${encodeURIComponent(target)}`;
  assert.equal((await exports.GET(new Request(url))).status, 403);
  assert.equal((await exports.GET(new Request(url + `&token=${TOKEN}`))).status, 403);
  assert.equal((await exports.GET(new Request(url, {headers: {'x-teacher-token': 'wrong'}}))).status, 403);
  const allowed = await exports.GET(new Request(url, {headers: {'x-teacher-token': TOKEN}}));
  assert.equal(allowed.status, 302);
  assert.equal(allowed.headers.get('location'), target);
  assert.equal((await exports.GET(new Request(`http://localhost/api/lecture-pass?code=${id}&to=${encodeURIComponent('/lectures/test-deck/../secret')}`, {headers: {'x-teacher-token': TOKEN}}))).status, 403);
  // CLS-117: 설문으로 잠긴 지난 수업 교안은 그 세션의 강사만 연다
  gate = {deck: {open: false, why: 'survey'}, gate: {}};
  assert.equal((await exports.GET(new Request(url, {headers: {'x-teacher-token': TOKEN}}))).status, 302);
  const student = await exports.GET(new Request(`http://localhost/api/lecture-pass?course=c&day=2026-12-30&to=${encodeURIComponent(target)}`));
  assert.equal(student.status, 403);
});

test('OPS-07: a poll that already has the latest revision gets only the number, and a change still comes through', async () => {
  const id = await lesson();
  await fill(id);
  const full = await view(id, A);
  assert.equal(typeof full, 'object');
  // 같은 번호를 가졌으면 화면용 내용을 만들지 않고 번호만
  assert.equal(await readPublicState(id, '', A, 0, full.revision), full.revision);
  // 옛 번호면 내용 전체, 본인 것만 가명 없이
  const old = await readPublicState(id, '', A, 0, full.revision - 1);
  assert.equal(old.revision, full.revision);
  assert.deepEqual(old, full);
  // 바뀐 뒤에는 예전 번호로 물어도 새 내용이 온다(같은 글자를 나눠 쓰는 기억이 옛것을 붙들지 않는다)
  await teacher(id, {action: 'patch', partial: {currentSlide: 1}});
  const next = await view(id, A);
  assert.ok(next.revision > full.revision);
  assert.equal(next.session.currentSlide, 1);
  assert.equal(await readPublicState(id, '', A, 0, full.revision) === full.revision, false);
  // 강사 화면에는 여전히 명단이 간다
  assert.ok((await view(id, '', TOKEN)).roster !== undefined);
});

test('CLS-77: only the teacher can clear student records, and the lesson itself stays', async () => {
  const id = await lesson();
  await fill(id);
  await teacher(id, {action: 'ink', slideNo: 4, stroke: {id: 's1', tool: 'pen', color: '#000', width: 0.01, points: [[0.1, 0.1], [0.2, 0.2]]}});
  await assert.rejects(student(id, {action: 'clearStudents'}));
  assert.equal(stored(id).responses.length, 1);
  const deck = stored(id).deck, slide = stored(id).session.currentSlide;
  await teacher(id, {action: 'clearStudents'});
  const s = stored(id);
  assert.deepEqual([s.responses, s.posts, s.reactions, s.surveyResponses, s.wordResponses], [[], [], [], [], []]);
  assert.deepEqual(s.roster, {});
  assert.equal(s.studentReport, null);
  assert.deepEqual(s.deck, deck);
  assert.equal(s.session.currentSlide, slide);
  assert.ok(Object.keys(s.ink ?? {}).length > 0, '판서는 남는다');
});

test('CLS-108: teacher-only cards reach students only as their own answer; the teacher sees all', async () => {
  const id = `lesson${++n}`;
  await teacher(id, {action: 'patch', partial: {}});
  await teacher(id, {action: 'deck', deck: {sessionId: id, classId: null, source: 'md', updatedAt: 1, slides: [
    {slideNo: 1, title: 's1', kind: 'normal', labNo: null, boardId: null, items: [], content: {id: 'secret-01', type: 'survey', prompt: '건의할 점', display: 'cards', options: [], multiple: false, private: true}},
    {slideNo: 2, title: 's2', kind: 'normal', labNo: null, boardId: null, items: [], content: {id: 'open-001', type: 'survey', prompt: 'TMI', display: 'cards', options: [], multiple: false}},
  ]}});
  await teacher(id, {action: 'patch', partial: {currentSlide: 1}});
  await student(id, {action: 'surveyRespond', slideId: 'secret-01', responderId: A, text: '앨리스 건의'});
  await student(id, {action: 'surveyRespond', slideId: 'secret-01', responderId: B, text: '밥 건의'});
  await teacher(id, {action: 'patch', partial: {currentSlide: 2}});
  await student(id, {action: 'surveyRespond', slideId: 'open-001', responderId: B, text: '밥 TMI'});
  const texts = (s) => s.surveyResponses.map((r) => r.text).sort();
  assert.equal(stored(id).deck.slides[0].content.private, true);
  assert.deepEqual(texts(await view(id, A)), ['밥 TMI', '앨리스 건의']);
  assert.deepEqual(texts(await view(id, '')), ['밥 TMI']);
  assert.deepEqual(texts(await view(id, '', TOKEN)), ['밥 TMI', '밥 건의', '앨리스 건의']);
});

test('CLS-109: review form — own answers only for students, answer key hidden until reveal, closed after reveal', async () => {
  const id = `lesson${++n}`;
  await teacher(id, {action: 'patch', partial: {}});
  const form = {id: 'form-0001', type: 'form', prompt: '돌아보기', items: [
    {kind: 'choice', q: '정답은?', o: ['가', '나', '다', '라'], a: 2},
    {kind: 'text', q: '건의', private: true},
  ]};
  await teacher(id, {action: 'deck', deck: {sessionId: id, classId: null, source: 'md', updatedAt: 1, slides: [
    {slideNo: 1, title: 's1', kind: 'normal', labNo: null, boardId: null, items: [], content: form},
  ]}});
  await teacher(id, {action: 'patch', partial: {currentSlide: 1}});
  await student(id, {action: 'surveyRespond', slideId: 'form-0001', responderId: A, answers: [2, '앨리스 건의']});
  await student(id, {action: 'surveyRespond', slideId: 'form-0001', responderId: B, answers: [0, null]});
  const mineA = await view(id, A);
  assert.equal(mineA.surveyResponses.length, 1);
  assert.equal('a' in mineA.deck.slides[0].content.items[0], false);
  const t = await view(id, '', TOKEN);
  assert.equal(t.surveyResponses.length, 2);
  assert.equal(t.deck.slides[0].content.items[0].a, 2);
  await teacher(id, {action: 'patch', partial: {revealAnswer: true}});
  assert.equal((await view(id, A)).deck.slides[0].content.items[0].a, 2);
  await assert.rejects(student(id, {action: 'surveyRespond', slideId: 'form-0001', responderId: A, answers: [1, null]}));
});
