import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { isMissingPracticeFunction } from '../lib/practice/rpc.ts';

function load(file, mocks) {
  const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, require: (id) => {
    if (!(id in mocks)) throw new Error('Unexpected import ' + id);
    return mocks[id];
  }, Response, URL, process: { env: {} } });
  return exports;
}

function service(error, open = false) {
  const calls = [];
  const api = load('lib/practice/train.ts', {
    'server-only': {},
    '@/lib/supabase/server': { createUserClient: async () => ({ rpc: async (...args) => { calls.push(args); return { data: error ? null : { correct: true, cap: 0 }, error }; } }) },
    '@/lib/auth/game': { checkGame: async () => ({ open }) },
    '@/lib/space/train': {
      readTrain: async () => { calls.push(['old-list']); return { problems: [] }; },
      submitTrain: async () => { calls.push(['old-submit']); return { correct: true }; },
      revealTrain: async () => { calls.push(['old-reveal']); return { code: 'print(1)' }; },
    },
    './rpc': { isMissingPracticeFunction },
  });
  return { api, calls };
}

test('일반 회원도 새 목록·채점·정답 보기 RPC를 호출한다', async () => {
  const { api, calls } = service(null);
  await api.readPracticeTrain(false);
  await api.practiceTrainAction('submit', 'TR-001', 1, ['name']);
  await api.practiceTrainAction('reveal', 'TR-001', 2);
  assert.deepEqual(calls.map(c => c[0]), ['practice_train_list', 'practice_train_submit', 'practice_train_reveal']);
  assert.equal(calls[1][1].p_answer[0], 'name');
  assert.equal('p_answer' in calls[2][1], false);
});

test('미적용 DB: 일반 회원은 기존 훈련 권한을 우회하지 않는다', async () => {
  const { api, calls } = service({ code: 'PGRST202' });
  assert.equal(await api.readPracticeTrain(false), null);
  assert.ok('error' in await api.practiceTrainAction('submit', 'TR-001', 1, ['name']));
  assert.ok('error' in await api.practiceTrainAction('reveal', 'TR-001', 1));
  assert.equal(calls.some(c => c[0].startsWith('old')), false);
});

test('미적용 DB: 마을 회원은 기존 훈련 기능을 계속 사용한다', async () => {
  const { api, calls } = service({ code: 'PGRST202' }, true);
  await api.readPracticeTrain(true);
  await api.practiceTrainAction('submit', 'TR-001', 1, ['name']);
  await api.practiceTrainAction('reveal', 'TR-001', 1);
  assert.deepEqual(calls.filter(c => c[0].startsWith('old')).map(c => c[0]), ['old-list', 'old-submit', 'old-reveal']);
});

test('DB 권한·연결 오류에서는 기존 RPC로 우회하지 않는다', async () => {
  for (const code of ['42501', '08006']) {
    const { api, calls } = service({ code }, true);
    await assert.rejects(() => api.readPracticeTrain(true));
    assert.ok('error' in await api.practiceTrainAction('reveal', 'TR-001', 1));
    assert.equal(calls.some(c => c[0].startsWith('old')), false);
  }
});

function route(access = 'forbidden', libCorrect = true) {
  const calls = [], notes = [];
  const { POST } = load('app/api/practice/route.ts', {
    '@/lib/auth/sessionUser': { sessionUserId: async () => (access === 'anonymous' ? null : 'u1') },
    '@/lib/auth/config': { authConfig: () => true },
    '@/lib/practice/categories': { isTrainId: v => typeof v === 'string' && /^TR-\d{3}$/.test(v), isLibraryId: v => typeof v === 'string' && /^PB-\d{3}$/.test(v) },
    '@/lib/practice/library': { gradeLibrary: () => ({ correct: libCorrect, wrong: [] }), revealLibrary: () => ({ code: 'print(1)' }) },
    '@/lib/practice/bankAward': { awardBank: async (...args) => { calls.push(['award', ...args]); return null; }, revealBankAward: async () => {} },
    '@/lib/practice/mistakes': { noteMistake: async (...args) => { notes.push(args); } },
    '@/lib/practice/train': { practiceTrainAction: async (...args) => { calls.push(args); return { correct: true }; } },
  });
  const request = (body, origin = 'https://example.test') => new Request('https://example.test/api/practice', { method: 'POST', headers: { origin }, body: JSON.stringify(body) });
  return { POST, request, calls, notes };
}

test('채점 API는 비로그인·다른 출처·잘못된 단계와 답안을 차단한다', async () => {
  const body = { do: 'submit', problem: 'TR-001', stage: 1, answer: ['name'] };
  const anon = route('anonymous');
  assert.equal((await anon.POST(anon.request(body))).status, 401);
  assert.equal(anon.calls.length, 0);
  const member = route();
  assert.equal((await member.POST(member.request(body, 'https://evil.test'))).status, 403);
  for (const change of [{ stage: 0 }, { stage: 4 }, { answer: null }, { answer: [1] }, { problem: 'TR-001x' }, { do: 'delete' }]) {
    assert.equal((await member.POST(member.request({ ...body, ...change }))).status, 400);
  }
  assert.equal(member.calls.length, 0);
  assert.equal((await member.POST(member.request(body))).status, 200);
  assert.equal(member.calls.length, 1);
});

test('오답 노트: 틀리면 wrong, 맞히면 right, 정답 보기는 reveal로 남긴다(PRAC-17)', async () => {
  const wrong = route('member', false);
  await wrong.POST(wrong.request({ do: 'submit', problem: 'PB-001', stage: 2, answer: { output: 'x' } }));
  assert.deepEqual(wrong.notes, [['PB-001', 2, 'wrong']]);
  const right = route('member', true);
  await right.POST(right.request({ do: 'submit', problem: 'PB-001', stage: 1, answer: ['a'] }));
  await right.POST(right.request({ do: 'reveal', problem: 'PB-001', stage: 3 }));
  await right.POST(right.request({ do: 'submit', problem: 'TR-001', stage: 1, answer: ['a'] }));
  assert.deepEqual(right.notes, [['PB-001', 1, 'right'], ['PB-001', 3, 'reveal'], ['TR-001', 1, 'right']]);
  const anon = route('anonymous', false);
  await anon.POST(anon.request({ do: 'submit', problem: 'PB-001', stage: 1, answer: ['a'] }));
  assert.equal(anon.notes.length, 0);
});

test('오답 노트 SQL: 본인 것만 읽고, 직접 쓰기는 막고, 되돌리기가 있다', () => {
  const sql = readFileSync(new URL('../docs/sql/20261214_practice_mistakes.sql', import.meta.url), 'utf8');
  assert.match(sql, /enable row level security/);
  assert.match(sql, /using \(user_id = auth\.uid\(\)\)/);
  assert.match(sql, /revoke all on public\.practice_mistakes from anon, authenticated/);
  assert.match(sql, /security definer set search_path = ''/);
  assert.doesNotMatch(sql.replace(/--.*$/gm, ''), /train_progress|footprints|practice_bank_progress/); // 주석 밖에서 다른 표를 건드리지 않는다
  const rb = readFileSync(new URL('../docs/sql/20261214_practice_mistakes.rollback.sql', import.meta.url), 'utf8');
  assert.match(rb, /drop table if exists public\.practice_mistakes/);
});

test('채점 API는 오답 노트와 발자국 기록을 차례로가 아니라 함께 부른다(PRAC-33)', async () => {
  const order = [];
  const slow = (name) => async () => { order.push(`${name}:start`); await new Promise((r) => setTimeout(r, 30)); order.push(`${name}:end`); return null; };
  const { POST } = load('app/api/practice/route.ts', {
    '@/lib/auth/sessionUser': { sessionUserId: async () => 'u1' },
    '@/lib/auth/config': { authConfig: () => true },
    '@/lib/practice/categories': { isTrainId: () => false, isLibraryId: () => true },
    '@/lib/practice/library': { gradeLibrary: () => ({ correct: true, wrong: [] }), revealLibrary: () => null },
    '@/lib/practice/bankAward': { awardBank: slow('award'), revealBankAward: async () => {} },
    '@/lib/practice/mistakes': { noteMistake: slow('note') },
    '@/lib/practice/train': { practiceTrainAction: async () => ({ correct: true }) },
  });
  const res = await POST(new Request('https://example.test/api/practice', { method: 'POST', headers: { origin: 'https://example.test' }, body: JSON.stringify({ do: 'submit', problem: 'PB-001', stage: 1, answer: ['a'] }) }));
  assert.equal(res.status, 200);
  assert.deepEqual(order.slice(0, 2).sort(), ['award:start', 'note:start']);
});

test('채점 API는 로그인 확인에 profiles 조회(checkAdmin)를 쓰지 않는다(PRAC-33)', () => {
  for (const f of ['app/api/practice/route.ts', 'app/api/practice/bank/route.ts']) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /checkAdmin/);
    assert.match(src, /sessionUserId/);
  }
});
