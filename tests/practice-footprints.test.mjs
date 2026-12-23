// PRAC-11 배움 오솔길 발자국: SQL 권한·규칙과 정답 키 스크립트를 확인한다(DB 접속 없음).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const sql = readFileSync('docs/sql/20261214_practice_bank_footprints.sql', 'utf8');
const rollback = readFileSync('docs/sql/20261214_practice_bank_footprints.rollback.sql', 'utf8');

test('정답 키 표는 RLS를 켜고 누구에게도 읽기 권한이 없다', () => {
  assert.match(sql, /alter table public\.practice_bank_keys enable row level security/);
  assert.match(sql, /revoke all on table public\.practice_bank_keys from public, anon, authenticated/);
  assert.doesNotMatch(sql, /grant [^;]*on table public\.practice_bank_keys/);
  assert.doesNotMatch(sql, /create policy [^;]*practice_bank_keys/);
});

test('함수는 security definer · 빈 search_path · authenticated만 실행', () => {
  for (const f of ['practice_bank_status', 'practice_bank_submit', 'practice_bank_reveal']) {
    const body = sql.slice(sql.indexOf(`create function public.${f}(`));
    assert.match(body.slice(0, 300), /security definer set search_path = ''/, f);
  }
  assert.match(sql, /from public, anon;/);
  assert.match(sql, /grant execute on function public\.practice_bank_status\(\), public\.practice_bank_submit\(text, integer, jsonb\), public\.practice_bank_reveal\(text, integer\) to authenticated/);
});

test('훈련장 규칙: kind quiz · 고르기·빈칸 1 · 코드 train_reward · 2배 · 고르기 첫 시도만 · 정답 봄 0', () => {
  assert.match(sql, /'quiz', 'practice:' \|\| p_problem/);
  assert.match(sql, /when k\.kind in \('pick', 'fill'\) then 1 else public\.train_reward\(p_stage\)/);
  assert.match(sql, /case when bonus then 2 else 1 end/);
  assert.match(sql, /k\.kind = 'pick' and tries > 0/);
  assert.match(sql, /gained > 0 or revealed/);
  assert.match(sql, /game_open_for_me/);
});

test('되돌리기는 함수와 표를 모두 지운다', () => {
  for (const x of ['practice_bank_submit', 'practice_bank_reveal', 'practice_bank_status', 'practice_out', 'practice_bank_progress', 'practice_bank_keys']) assert.match(rollback, new RegExp(x));
});

test('정답 키 스크립트 --dry는 열린 문제 키만 센다(DB 접속 없음)', () => {
  const out = execFileSync(process.execPath, ['scripts/sync-practice-keys.mjs', '--dry'], { encoding: 'utf8' });
  const n = Number(/정답 키 (\d+)줄/.exec(out)?.[1]);
  const course = JSON.parse(readFileSync('content/practice/course.json', 'utf8')).items;
  assert.ok(n > course.length, out);
  assert.match(out, /pick: \d+/);
  assert.match(out, /output: \d+/);
});

test('운영 DB는 --prod 없이 쓰지 않는다', () => {
  assert.throws(() => execFileSync(process.execPath, ['scripts/sync-practice-keys.mjs', '--ref=xytojvrpsksavwjfhwwh'], { encoding: 'utf8', stdio: 'pipe' }));
});

test('--skip-subject로 숨긴 과목 키를 빼면 줄 수가 준다', () => {
  const all = Number(/정답 키 (\d+)줄/.exec(execFileSync(process.execPath, ['scripts/sync-practice-keys.mjs', '--dry'], { encoding: 'utf8' }))[1]);
  const pub = Number(/정답 키 (\d+)줄/.exec(execFileSync(process.execPath, ['scripts/sync-practice-keys.mjs', '--dry', '--skip-subject=prompt-design'], { encoding: 'utf8' }))[1]);
  const course = JSON.parse(readFileSync('content/practice/course.json', 'utf8')).items.filter((i) => i.subject === 'prompt-design');
  const n = course.reduce((s, i) => s + (i.step ? 3 : ['pick', 'fill', 'order', 'match', 'spot'].includes(i.kind) ? 1 : 0), 0);
  assert.equal(all - pub, n);
});
