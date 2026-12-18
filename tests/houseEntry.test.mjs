import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { housePass, housePolicy } from '../lib/space/houseEntryTicket.ts';
import { mayStay, verifyHousePass, verifyHousePolicy } from '../chat-server/house.mjs';
import { readHouseEntry, entryRefusal } from '../lib/space/houseEntry.ts';

// 집 출입(GAME-222): 사이트가 서명한 표를 마을 서버가 그대로 받아야 한다
const secret = 'local-test-only-secret-'.repeat(3);
const idOf = (u) => createHash('sha256').update(`${secret}:space:${u}`).digest('hex');
const teamOf = (t) => createHash('sha256').update(`${secret}:team:${t}`).digest('hex').slice(0, 16);

test('들어가기 표: 사이트가 낸 표를 마을 서버가 본인 · 그 집일 때만 받는다', () => {
  const pass = housePass(secret, 'u-1', 'f3');
  assert.equal(verifyHousePass(pass, secret, idOf('u-1'), 'f3').house, 'f3');
  assert.throws(() => verifyHousePass(pass, secret, idOf('u-2'), 'f3'));
  assert.throws(() => verifyHousePass(pass, secret, idOf('u-1'), 'f2'));
  assert.throws(() => verifyHousePass(pass, 'other-secret-'.repeat(4), idOf('u-1'), 'f3'));
  assert.throws(() => verifyHousePass(pass, secret, idOf('u-1'), 'f3', Date.now() + 130_000)); // 2분 지나면
});

test('출입 표: 초대받은 사람 · 같은 팀만 남고, 나만이면 집주인만', () => {
  const pol = verifyHousePolicy(housePolicy(secret, { ownerId: 'o', house: 'f3', mode: 'invited', invites: ['g1'], team: 'team-9' }), secret, idOf('o'));
  assert.equal(mayStay(pol, { id: idOf('o') }), true);
  assert.equal(mayStay(pol, { id: idOf('g1') }), true);
  assert.equal(mayStay(pol, { id: idOf('x'), team: teamOf('team-9') }), true);
  assert.equal(mayStay(pol, { id: idOf('x'), team: teamOf('team-1') }), false);
  assert.equal(mayStay(pol, { id: idOf('x') }), false);
  const solo = verifyHousePolicy(housePolicy(secret, { ownerId: 'o', house: 'f3', mode: 'me', invites: ['g1'], team: null }), secret, idOf('o'));
  assert.equal(mayStay(solo, { id: idOf('g1') }), false);
  assert.throws(() => verifyHousePolicy(housePolicy(secret, { ownerId: 'o', house: 'f3', mode: 'me', invites: [], team: null }), secret, idOf('g1'))); // 집주인만 보낼 수 있다
});

test('응답 읽기 · 못 들어갈 때 말 · DB는 집주인만 바꾸고 함수로만 연다', () => {
  assert.deepEqual(readHouseEntry({ ok: true, mine: false, mode: 'zzz' }), { ok: true, mine: false, mode: 'all', invites: [] });
  assert.match(entryRefusal(readHouseEntry({ ok: false, mode: 'invited' })), /초대받은/);
  const sql = readFileSync(new URL('../docs/sql/20261218_house_entry.sql', import.meta.url), 'utf8');
  assert.match(sql, /default 'all'/);
  assert.match(sql, /l\.owner <> uid then raise exception '내 집에서만/);
  assert.match(sql, /house_invites enable row level security/);
  assert.match(sql, /references auth\.users\(id\) on delete cascade/); // 탈퇴하면 초대받은 기록도
  assert.doesNotMatch(sql, /grant execute[^;]*to anon/);
});
