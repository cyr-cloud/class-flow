import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { actScene, blockedBy, canOpen, checkDoc, enterSpot, meets, newState, sceneView, settleRooms, shownCases, viewCase } from '../lib/space/caseEngine.ts';
// 진짜 사건이 아니라 시험용 가짜 이야기
const room = { id: 'r', name: '방', img: '/r.webp', width: 100, height: 100, floor: [[0, 0], [100, 0], [100, 100], [0, 100]], blocks: [], fronts: [], start: { x: 50, y: 50 }, exits: [{ id: 'out', name: '나가기', at: { x: 50, y: 90 } }], stations: [{ id: 'a', name: '책상', at: { x: 50, y: 50 }, crop: [0, 0, 50, 50], things: [{ id: 'box', name: '상자', box: [0, 0, 9, 9] }, { id: 'lamp', name: '서랍', box: [10, 0, 9, 9] }] }] };
const doc = {
  title: '시험', job: 'AX 컨설턴트', stars: 1, intro: '시험', faces: {}, start: ['a'], taken: 'in', solved: 'fin',
  evidence: { a: { id: 'a', icon: '1', name: '가', desc: '가' }, b: { id: 'b', icon: '2', name: '나', desc: '나' }, c: { id: 'c', icon: '3', name: '다', desc: '다' } },
  counts: { think: ['kim', 'claim:q'], game: ['door'], learn: ['sql'] }, todo: [{ if: ['!door'], text: '문 열기', spot: 'door' }, { if: ['door', '!room'], text: '방 보기' }],
  spots: [{ id: 'kim', zone: 'office', x: 1, y: 1, name: '김', char: 1, idle: '바빠요', go: [{ if: ['!in'], scene: 'in' }, { if: ['room', '!kim'], scene: 'kim' }] }, { id: 'door', zone: 'office', x: 2, y: 2, name: '문', img: '/d.webp', when: ['in'], idle: '잠김', go: [{ if: ['!door'], scene: 'door' }, { scene: 'room' }] }],
  scenes: {
    in: { kind: 'story', bg: '', who: '김', role: '', beats: [{ who: '김', text: '도와줘요' }] },
    door: { kind: 'sudoku', bg: '', title: '', help: '', puzzle: [[0]], icons: ['1'], names: ['1'], boxW: 1, boxH: 1, mark: [], next: 'room' },
    room: { kind: 'room', bg: '', need: ['door'], map: room, leave: { need: ['b'], text: '{n}개 남음' }, plain: '{name} 평범', looks: { lamp: { look: [{ if: ['!light'], text: '손전등', flag: 'light' }, { text: '빈 서랍' }] }, box: { light: [{ text: '찾았다', give: ['b'] }] } } },
    kim: { kind: 'talk', bg: '', need: ['room', '!kim'], who: '김', role: '', intro: [{ who: '김', text: '왔어요?' }], wrong: '아닌데요', next: 'sql', stages: [{ title: '증언', lines: [{ id: 'x', text: '안 갔어요', press: [], ok: ['b'], hit: [{ who: '나', text: '갔잖아요' }] }, { id: 'y', text: '참말', press: [{ who: '김', text: '네' }] }], after: [{ who: '김', text: '비밀끝말' }] }] },
    sql: { kind: 'sql', bg: '', need: ['kim'], title: '', db: '', tables: [], items: [], next: 'board', asks: [{ ok: 's1', type: 'nums', answer: '10,9', label: '', title: '', hints: ['비밀힌트'], miss: '아니', give: ['c'] }] },
    board: { kind: 'board', bg: '', need: ['sql'], next: 'fin', claims: [{ id: 'q', question: '?', options: ['ㄱ', 'ㄴ'], need: 2, a: 1, ev: ['b', 'c'] }] },
    fin: { kind: 'story', bg: '', need: ['board'], who: '김', role: '', beats: [], next: 'rep' }, rep: { kind: 'report', bg: '', need: ['fin'], stars: [0, 2], recap: [], tail: '' },
  },
};
const act = (s, id, a) => { assert.ok(canOpen(doc, s, id), `${id} 열 수 있어야 함`); return actScene(id, doc, s, a); };
test('자료 점검이 틀린 이름을 찾는다', () => { assert.deepEqual(checkDoc(doc), []); assert.ok(checkDoc({ ...doc, start: ['zz'] }).length); });
test('조건', () => { const s = newState(doc); assert.ok(meets(s, ['e:a', '!e:b', '!in'])); assert.ok(!meets(s, ['in'])); });
test('처음부터 끝까지: 순서를 건너뛸 수 없고 정답은 화면에 가지 않는다', () => {
  const s = newState(doc);
  assert.deepEqual(viewCase('ax99', doc, s).spots.map((p) => p.id), ['kim']);
  assert.deepEqual(viewCase('ax99', doc, s).evidence, []);
  for (const x of ['door', 'room', 'kim', 'sql', 'board', 'fin', 'rep']) assert.equal(canOpen(doc, s, x), false, x);
  assert.deepEqual(enterSpot(doc, s, 'kim'), { scene: 'in' }); act(s, 'in', { do: 'end' });
  assert.deepEqual(viewCase('ax99', doc, s).spots.map((p) => p.id), ['kim', 'door']); assert.deepEqual(viewCase('ax99', doc, s).todo, [{ text: '문 열기', spot: 'door' }]);
  assert.deepEqual(enterSpot(doc, s, 'kim'), { idle: '바빠요', who: '김' });
  assert.equal(act(s, 'door', { do: 'skip' }).next, 'room'); assert.equal(s.skip, 1);
  assert.equal(act(s, 'room', { do: 'leave' }).text, '1개 남음');
  assert.equal(act(s, 'room', { do: 'look', thing: 'box', tool: 'light' }), null, '손전등이 없으면 비출 수 없다');
  act(s, 'room', { do: 'look', thing: 'lamp', tool: 'look' }); assert.equal(act(s, 'room', { do: 'look', thing: 'lamp', tool: 'look' }).look.text, '빈 서랍');
  assert.deepEqual(act(s, 'room', { do: 'look', thing: 'box', tool: 'light' }).got, ['b']); assert.ok(act(s, 'room', { do: 'leave' }).end);
  const v = JSON.stringify(sceneView('kim', doc, s)); assert.ok(!v.includes('비밀끝말') && !v.includes('갔잖아요') && !v.includes('"ok"'));
  assert.equal(act(s, 'kim', { do: 'next' }), null, '거짓을 못 찾으면 넘어갈 수 없다');
  assert.equal(act(s, 'kim', { do: 'show', line: 'x', evidence: 'c' }), null, '없는 증거는 못 낸다');
  for (let i = 0; i < 5; i++) act(s, 'kim', { do: 'show', line: 'y', evidence: 'a' }); assert.equal(s.miss, 5); assert.equal(s.talk.kim.lamps, 5);
  assert.ok(act(s, 'kim', { do: 'show', line: 'x', evidence: 'b' }).ok); assert.equal(act(s, 'kim', { do: 'next' }).next, 'sql');
  assert.ok(!JSON.stringify(sceneView('sql', doc, s)).includes('비밀힌트')); act(s, 'sql', { do: 'hint' }); assert.ok(JSON.stringify(sceneView('sql', doc, s)).includes('비밀힌트')); assert.equal(s.hint, 1);
  assert.equal(act(s, 'sql', { do: 'answer', answer: '9' }).ok, false); assert.ok(act(s, 'sql', { do: 'answer', answer: '9, 10' }).end);
  assert.ok(!('a' in sceneView('board', doc, s).claims[0]) && !('ev' in sceneView('board', doc, s).claims[0]));
  assert.equal(act(s, 'board', { do: 'done' }), null); assert.equal(act(s, 'board', { claim: 'q', option: 1, evidence: ['a', 'b'] }).ok, false); assert.ok(act(s, 'board', { claim: 'q', option: 1, evidence: ['c', 'b'] }).ok);
  act(s, 'board', { do: 'done' }); act(s, 'fin', { do: 'end' });
  const end = viewCase('ax99', doc, s); assert.deepEqual(end.spots, [], '해결하면 의뢰인과 문이 사라진다'); assert.ok(end.solved); assert.equal(end.score.stars, 1); assert.equal(end.got.think[0], 2);
  assert.ok(canOpen(doc, s, 'rep')); assert.equal(enterSpot(doc, s, 'kim'), null);
});
// 2026-12-28 사용자 「앞사건을 깨야 다음사건이 보이게 만들어줘, 대신 직무별로 하나씩은 보이게」
test('사건은 직무마다 앞을 풀어야 다음이 보인다', () => {
  const f = (id, job, solved = false, locked = false, stars = 1) => ({ id, job, solved, locked, stars }), ids = (l) => [...shownCases(l)].join();
  assert.equal(ids([f('a1', 'AX'), f('a2', 'AX'), f('d1', '데이터'), f('d2', '데이터')]), 'a1,d1');
  assert.equal(ids([f('a1', 'AX', true), f('a2', 'AX'), f('d1', '데이터'), f('a3', 'AX')]), 'a1,a2,d1');
  // 뒤 사건을 먼저 풀었던 사람도 앞에서부터 다시 하나씩
  assert.equal(ids([f('a1', 'AX'), f('a2', 'AX', true), f('a3', 'AX')]), 'a1');
  // 존이 안 열린 사건은 보여 주되 뒤를 막지 않는다
  assert.equal(ids([f('a1', 'AX', true), f('a2', 'AX', false, true), f('a3', 'AX'), f('a4', 'AX')]), 'a1,a2,a3');
  assert.equal(ids([f('a1', 'AX', true), f('a2', 'AX', true)]), 'a1,a2');
  // 어려움(3)부터는 안 풀어도 다음이 열리고, 보통(2)은 풀어야 열린다(2026-12-29 「섞이게 짜 줘」)
  assert.equal(ids([f('a1', 'PM', true), f('a2', 'PM', false, false, 3), f('a3', 'PM', false, false, 2), f('a4', 'PM')]), 'a1,a2,a3');
  // 앞쪽에 새 사건을 끼워 넣어도 이미 시작한 사건은 사라지지 않고, 그다음 것은 새 사건을 풀어야 열린다
  assert.equal(ids([f('a1', 'PM', true), f('new', 'PM'), { ...f('a2', 'PM'), begun: true }, f('a3', 'PM')]), 'a1,new,a2');
});

test('분석 화면(desk): 정답은 화면에 보내지 않고, 줄을 모두 맞게 골라야 다음 것으로 넘어간다', () => {
  const doc = { title: 'd', job: 'PM', stars: 1, intro: '', faces: {}, evidence: { e1: { id: 'e1', icon: '', name: '', desc: '' } }, start: [], taken: 'd', solved: 'd', counts: { think: [], game: [], learn: ['d'] }, todo: [], spots: [{ id: 's', zone: 'village', x: 0, y: 0, name: 's', idle: '', go: [{ scene: 'd' }] }],
    scenes: { d: { kind: 'desk', bg: '', title: '', help: '', app: '', skin: 'analytics', period: '', pages: [{ id: 'p', group: '', icon: '', name: '', tables: [{ name: '', heads: ['a'], rows: [{ id: 'r1', cells: ['1'] }, { id: 'r2', cells: ['2'] }, { id: 'r3', cells: ['3'] }] }] }], asks: [{ ok: 'q1', title: '', rows: ['r1', 'r2'], hints: ['h'], miss: '{n}줄', give: ['e1'] }, { ok: 'q2', title: '', num: 60, unit: '개', hints: [], miss: '아니에요', give: [] }] } } };
  assert.deepEqual(checkDoc(doc), []);
  const s = newState(doc), v = JSON.stringify(sceneView('d', doc, s));
  assert.ok(!/"num"|"miss"|"give"|\["r1","r2"\]/.test(v));
  assert.equal(actScene('d', doc, s, { do: 'answer', rows: ['r1', 'r3'] }).text, '1줄');
  assert.equal(actScene('d', doc, s, { do: 'answer', rows: ['r1', 'r2', 'r3'] }).ok, false);
  assert.deepEqual(actScene('d', doc, s, { do: 'answer', rows: ['r2', 'r1'] }).got, ['e1']);
  assert.equal(actScene('d', doc, s, { do: 'answer', answer: '' }).ok, false);
  assert.equal(actScene('d', doc, s, { do: 'answer', answer: '60' }).end, true);
});
test('실제 도구와 같은 화면(ui, GAME-368): 배치와 합계는 화면에 보내고, 정답은 그대로 숨긴다', () => {
  const table = { name: 't', heads: ['이벤트 이름', '이벤트 수'], total: ['', 3], share: [1], sort: 1, rows: [{ id: 'r1', cells: ['a', 2] }, { id: 'r2', cells: ['b', 1] }] };
  const scene = { kind: 'desk', bg: '', title: '', help: '', app: '', skin: 'analytics', ui: { kind: 'ga4', prop: 'p', acct: 'a' }, period: '', pages: [{ id: 'p', group: '', icon: '', name: '이벤트', at: 'reports', topic: 't', tables: [table] }], asks: [{ ok: 'q1', title: '', rows: ['r1'], hints: [], miss: '비밀', give: [] }] };
  const d = { ...doc, scenes: { ...doc.scenes, tool: scene } }, v = sceneView('tool', d, newState(d));
  assert.equal(v.ui.kind, 'ga4'); assert.deepEqual(v.pages[0].tables[0].total, ['', 3]); assert.ok(!/비밀|"give"/.test(JSON.stringify(v)));
});
test('심문: 증거는 맞고 문장만 틀리면 틀림으로 세지 않는다. 첫 사건에서만 순서를 알려 준다', () => {
  const line = (id, ok) => ({ id, text: id, press: [], ...(ok ? { ok: [ok], hit: [{ who: '나', text: '이상' }] } : {}) });
  const d = { ...doc, stars: 1, scenes: { ...doc.scenes, kim: { ...doc.scenes.kim, need: undefined, stages: [{ title: '', lines: [line('p', 'a'), line('q', 'b'), line('r')], after: [] }] } } }, s = { ...newState(d), ev: ['a', 'b'] };
  assert.equal(sceneView('kim', d, s).coach, true); assert.equal(sceneView('kim', { ...d, stars: 3 }, s).coach, false);
  assert.match(actScene('kim', d, s, { do: 'show', line: 'r', evidence: 'a' }).beats[0].text, /다른 문장/); assert.equal(s.miss, 0); assert.equal(s.talk.kim.lamps, 5);
  assert.ok(actScene('kim', d, s, { do: 'show', line: 'p', evidence: 'a' }).beats[0].hit); assert.equal(sceneView('kim', d, s).coach, false);
  assert.equal(actScene('kim', d, s, { do: 'show', line: 'r', evidence: 'a' }).text, '4'); assert.equal(s.miss, 1);
});

test('증거를 다 찾으면 문까지 걸어가지 않아도 조사가 끝나고, 예전에 멈춘 기록도 풀린다', () => {
  const s = newState(doc); act(s, 'in', { do: 'end' }); act(s, 'door', { do: 'end' }); act(s, 'room', { do: 'look', thing: 'lamp', tool: 'look' });
  assert.equal(sceneView('room', doc, s).full, false); assert.equal(act(s, 'room', { do: 'look', thing: 'box', tool: 'light' }).full, true);
  assert.ok(s.done.includes('room')); assert.equal(sceneView('room', doc, s).full, true); assert.ok(act(s, 'room', { do: 'leave' }).end);
  const old = { ...structuredClone(s), done: s.done.filter((x) => x !== 'room') }; assert.ok(settleRooms(doc, old).done.includes('room'));
  assert.ok(!settleRooms(doc, newState(doc)).done.includes('room'));
});

test('최고 난이도(GAME-312): 등불 3개, 추리는 다 채운 뒤 한꺼번에 채점하고 틀린 수만 알려 준다', async () => {
  const { actScene: act, newState: fresh, sceneView: see, TOP_LAMPS } = await import('../lib/space/caseEngine.ts');
  const claim = (id, a) => ({ id, question: id, options: ['가', '나'], need: 1, a, ev: ['x'] });
  const doc = { title: '', job: 'PM', stars: 5, intro: '', faces: {}, evidence: { x: { id: 'x' }, z: { id: 'z' } }, start: ['x', 'z'], taken: 'b', solved: 'b', counts: { think: [], game: [], learn: [] }, todo: [], spots: [], scenes: {
    b: { kind: 'board', bg: '', claims: [claim('p', 0), claim('q', 1)] }, t: { kind: 'talk', bg: '', who: '가', role: '', intro: [], wrong: '아니', stages: [{ title: '', lines: [{ id: 'l', text: '', press: [], ok: ['x'], hit: [{ who: '나', text: '' }] }], after: [] }] } } };
  const s = fresh(doc), all = { p: { option: 0, evidence: ['x'] }, q: { option: 1, evidence: ['x'] } };
  assert.equal(see('b', doc, s).all, true);
  assert.equal(see('t', doc, s).lamps.max, TOP_LAMPS);
  assert.equal(act('b', doc, s, { do: 'claim', claim: 'p', option: 0, evidence: ['x'] }), null, '하나씩은 확인할 수 없다');
  assert.equal(act('b', doc, s, { do: 'judge', all: { p: all.p } }), null, '다 채워야 한다');
  const bad = act('b', doc, s, { do: 'judge', all: { ...all, q: { option: 1, evidence: ['z'] } } });
  assert.equal(bad.ok, false); assert.match(bad.text, /2개 가운데 1개/); assert.deepEqual(s.claims, {});
  assert.equal(act('b', doc, s, { do: 'judge', all }).ok, true);
  assert.equal(act('b', doc, s, { do: 'done' }).end, true);
  for (let i = 1; i <= TOP_LAMPS; i++) assert.equal(act('t', doc, s, { do: 'show', line: 'l', evidence: 'z' }).text, String(TOP_LAMPS - i || TOP_LAMPS));
  assert.equal(s.talk.t.lamps, TOP_LAMPS, '다 꺼지면 처음부터 세 개로');
  const old = fresh({ ...doc, stars: 3 });
  assert.equal(act('b', { ...doc, stars: 3 }, old, { do: 'claim', claim: 'p', option: 0, evidence: ['x'] }).ok, true, '다른 난이도는 그대로');
});

test('사건이 열리는 존: 가는 곳 가운데 가장 나중에 열리는 존이고, 앱의 모든 존에 이름표가 있다', async () => {
  const { caseZone } = await import('../lib/space/caseZone.ts');
  assert.equal(caseZone(['village']), 'village');
  assert.equal(caseZone(['village', 'office']), 'office');
  assert.equal(caseZone(['medieval', 'village']), 'medieval');
  const { COLLECTIONS } = await import('../lib/characters/model.ts'), ui = (await import('node:fs')).readFileSync('components/space/CaseFiles.tsx', 'utf8');
  const [names, icons] = ['ZONE:', 'ZONE_ICON:'].map((k) => ui.slice(ui.indexOf(`const ${k}`)).split('\n')[0]);
  for (const c of COLLECTIONS) if (c.space) { assert.equal(caseZone(['village', c.space]), c.space, `${c.name} 존이 순서에 없다`); assert.ok(names.includes(`${c.space}:`) && icons.includes(`${c.space}:`), `${c.name} 이름표가 없다`); }
});

test('나누기와 고르기: 틀린 곳을 알려 주고, 두 번 틀린 카드는 맞는 칸도 알려 준다(최고 난이도는 수만)', () => {
  const doc = (stars) => ({ title: '', job: '', stars, intro: '', faces: {}, start: [], evidence: [], spots: [], scenes: {
    s: { kind: 'sort', title: '', bg: '', need: [], cards: [{ id: 'a', text: '', bin: 'x' }, { id: 'b', text: '', bin: 'y' }], bins: [{ id: 'x', name: '', desc: '' }, { id: 'y', name: '', desc: '' }] },
    n: { kind: 'number', title: '', text: '', question: '', unit: '명', answer: 8, miss: '아니', bg: '', need: [] },
    f: { kind: 'form', title: '', help: '', bg: '', need: [], miss: '{n}칸', rows: [{ name: '', a: 1, list: ['', ''] }, { name: '', a: 0, list: ['', ''] }] } } });
  const d = doc(2), s = newState(d), no = { do: 'sort', where: { a: 'x', b: 'x' } };
  const one = actScene('s', d, s, no); assert.deepEqual([one.ok, one.wrong, one.fix], [false, ['b'], {}]);
  assert.deepEqual(actScene('s', d, s, no).fix, { b: 'y' }); assert.equal(s.miss, 2); assert.equal(s.hint, 0);
  assert.deepEqual(actScene('f', d, s, { do: 'pick', pick: [0, 0] }).wrong, ['0']);
  assert.equal(actScene('s', d, s, { do: 'sort', where: { a: 'x', b: 'y' } }).end, true);
  const miss = () => actScene('n', d, s, { do: 'answer', answer: '3' }).text; assert.equal(miss(), '아니'); miss(); assert.match(miss(), /정답: 8명/);
  const t = doc(5), u = newState(t), top = actScene('s', t, u, no); actScene('s', t, u, no);
  assert.equal(top.wrong, undefined); assert.equal(actScene('s', t, u, no).fix, undefined); assert.equal(actScene('f', t, u, { do: 'pick', pick: [0, 0] }).wrong, undefined);
});

test('추리판: 답과 증거 중 무엇이 틀렸는지 알려 주고, 세 번 틀리면 정답과 이을 증거를 알려 준다. 도움말은 미리 보내지 않는다', () => {
  const E = (id) => ({ id, icon: '', name: `증거${id}`, desc: '' });
  const d = { title: '', job: '', stars: 2, intro: '', faces: {}, start: ['p', 'q', 'r'], evidence: { p: E('p'), q: E('q'), r: E('r') }, spots: [], scenes: { b: { kind: 'board', bg: '', need: [], claims: [{ id: 'c', question: '?', options: ['가', '나'], need: 1, a: 1, ev: ['p', 'q'], tip: '비밀도움' }] } } };
  const s = newState(d), go = (option, ...evidence) => actScene('b', d, s, { do: 'claim', claim: 'c', option, evidence });
  assert.doesNotMatch(JSON.stringify(sceneView('b', d, s)), /비밀도움/);
  const half = go(1, 'r'); assert.deepEqual([half.ok, half.wrong], [false, ['r']]); assert.match(half.text, /답은 맞았어요.*증거r.*비밀도움/);
  assert.match(go(0, 'p').text, /답이 달라요/); assert.match(go(0, 'r').text, /정답: 나\. 이을 증거: 「증거p」, 「증거q」 가운데 1개/);
  assert.equal(go(1, 'q').ok, true);
});

test('나누기: 안내와 비교표는 보내고, 도움말과 이유는 틀린 카드에만 보낸다(GAME-340)', () => {
  const d = structuredClone(doc); d.scenes.sorting = { kind: 'sort', bg: '', title: '나누기', help: '무엇을 고르는지', heads: ['명단', '카드'], cards: [{ id: '1', text: '하나', bin: 'x', rows: [['이름', '가', '가']], hint: '여기를 보세요', why: '이래서예요' }, { id: '2', text: '둘', bin: 'y' }], bins: [{ id: 'x', name: 'X', desc: 'dx' }, { id: 'y', name: 'Y', desc: 'dy' }] };
  const s = newState(d), v = sceneView('sorting', d, s), play = () => actScene('sorting', d, s, { do: 'sort', where: { 1: 'y', 2: 'y' } });
  assert.equal(v.help, '무엇을 고르는지'); assert.deepEqual(v.cards[0], { id: '1', text: '하나', rows: [['이름', '가', '가']] }); assert.doesNotMatch(JSON.stringify(v), /여기를|이래서|"bin"/);
  assert.deepEqual(play().notes, { 1: '여기를 보세요' }); const again = play(); assert.deepEqual(again.notes, { 1: '이래서예요' }); assert.deepEqual(again.fix, { 1: 'x' });
});

test('GAME-351: 증거가 남아도 문 앞에서 나갈 수 있게 고르게 한다', () => {
  const src = readFileSync(new URL('../components/space/CaseFiles.tsx', import.meta.url), 'utf8');
  assert.match(src, /do: "leave" \}\)\.then\(\(r\) => \{ if \(r\?\.out && !r\.out\.ok\) setStay\(/);
  assert.match(src, /onClick=\{\(\) => \{ setStay\(null\); onClose\(\); \}\} className=\{GHOST\}>그래도 나가기/);
});

test('날짜 페이지 안내: 못 여는 사건이면 지금 먼저 풀 사건을 알려 준다(CLS-142)', () => {
  const f = (id, solved = false, stars = 1, job = 'AX') => ({ id, job, solved, locked: false, stars });
  const list = (...solved) => [f('ax00', solved.includes('ax00')), f('pm00', false, 1, 'PM'), f('wk01', solved.includes('wk01'), 2), f('ax01', solved.includes('ax01'), 2), f('ax02', false, 2)];
  assert.equal(blockedBy(list(), 'ax02')?.id, 'ax00');
  assert.equal(blockedBy(list('ax00'), 'ax02')?.id, 'wk01');
  assert.equal(blockedBy(list('ax00', 'wk01'), 'ax02')?.id, 'ax01');
  assert.equal(blockedBy(list('ax00', 'wk01', 'ax01'), 'ax02'), null);
  assert.equal(blockedBy(list(), 'ax00'), null);
  assert.equal(blockedBy(list(), 'none'), null);
  assert.equal(blockedBy([f('a', false, 3), f('b')], 'b'), null); // 어려움은 안 풀어도 다음이 열린다
});
test('못 연 존은 여는 방법을 알려 준다', async () => {
  const { howToOpen } = await import('../lib/space/caseZone.ts');
  assert.equal(howToOpen([]), null); assert.equal(howToOpen(['village', 'office']), null);
  assert.match(howToOpen(['medieval']), /^중세 왕국 존을 열어야 .*오피스 기본 캐릭터.*발자국 상점/);
  // 둘 다 잠겼으면 먼저 열리는 존부터
  assert.match(howToOpen(['fantasy', 'medieval']), /^중세 왕국, 판타지 모험대 존.*오피스 기본 캐릭터/);
  assert.ok(!howToOpen(['golmok']).includes('상점'));
});
