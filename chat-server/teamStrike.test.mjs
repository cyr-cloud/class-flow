import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { newTeamStrike, openTeamStrikeGo, teamStrikeHit, teamStrikeOn, teamStrikeResult, teamStrikeSide } from './teamStrike.mjs';

const secret = 's3', id = (c) => c.repeat(64), duel = '11111111-2222-3333-4444-555555555555';
const sign = (body, kind = 'teamstrikego', key = secret) => { const d = Buffer.from(JSON.stringify(body)).toString('base64url'); return `${d}.${createHmac('sha256', key).update(`space:${kind}:${d}`).digest('base64url')}`; };
const go = (over = {}) => ({ duel, a: [id('a'), id('b')], b: [id('c')], start: 1000, end: 16000, ...over });

test('team strike: start ticket opens only with a good signature, shape and time', () => {
  assert.deepEqual(openTeamStrikeGo(secret, sign(go()), 500), go());
  assert.equal(openTeamStrikeGo(secret, sign(go(), 'teamstrikego', 'other'), 500), null, 'wrong secret');
  assert.equal(openTeamStrikeGo(secret, sign(go(), 'strike'), 500), null, 'wrong kind');
  assert.equal(openTeamStrikeGo(secret, sign(go()), 16000), null, 'already over');
  assert.equal(openTeamStrikeGo(secret, sign(go({ end: 1000 + 60001 })), 500), null, 'too long');
  assert.equal(openTeamStrikeGo(secret, sign(go({ b: [] })), 500), null, 'empty side');
  assert.equal(openTeamStrikeGo(secret, sign(go({ b: [id('a')] })), 500), null, 'same person on both sides');
  assert.equal(openTeamStrikeGo(secret, sign(go({ a: ['x'] })), 500), null, 'bad id');
  assert.equal(openTeamStrikeGo(secret, sign(go({ duel: 'nope' })), 500), null, 'bad duel id');
  assert.equal(openTeamStrikeGo(secret, 'a.b.c', 500), null);
});

test('team strike: only hits on the other team during the window count, per team', () => {
  const f = newTeamStrike(go());
  assert.equal(teamStrikeSide(f, id('a')), 0);
  assert.equal(teamStrikeSide(f, id('c')), 1);
  assert.equal(teamStrikeSide(f, id('z')), -1);
  assert.equal(teamStrikeHit(f, id('a'), id('c'), 999), false, 'before start');
  assert.equal(teamStrikeHit(f, id('a'), id('c'), 1000), true);
  assert.equal(teamStrikeHit(f, id('b'), id('c'), 5000), true);
  assert.equal(teamStrikeHit(f, id('c'), id('a'), 5000), true);
  assert.equal(teamStrikeHit(f, id('a'), id('b'), 5000), false, 'own team');
  assert.equal(teamStrikeHit(f, id('a'), id('z'), 5000), false, 'bystander');
  assert.equal(teamStrikeHit(f, id('z'), id('a'), 5000), false, 'outsider cannot score');
  assert.equal(teamStrikeHit(f, id('a'), null, 5000), false, 'air');
  assert.equal(teamStrikeHit(f, id('a'), id('c'), 16001), false, 'after end');
  assert.deepEqual(f.hits, [2, 1]);
  assert.deepEqual(teamStrikeResult(f, 3, 20000), { duel, room: 3, hits: [2, 1], exp: 140000 });
  f.sent = true;
  assert.equal(teamStrikeOn(f, id('a'), 5000), false, 'nothing counts after the result is sent');
});

test('team strike: the site and the village server read each other\'s signatures', async () => {
  const { signTeamStrikeGo, openTeamStrikeResult } = await import('../lib/space/teamStrikeToken.ts');
  const { spaceId } = await import('../lib/space/oxToken.ts');
  const u1 = '00000000-0000-0000-0000-000000000001', u2 = '00000000-0000-0000-0000-000000000002';
  const opened = openTeamStrikeGo(secret, signTeamStrikeGo(secret, duel, [{ user_id: u1, side: 1 }, { user_id: u2, side: 2 }], 1000, 16000), 500);
  assert.deepEqual(opened, { duel, a: [spaceId(secret, u1)], b: [spaceId(secret, u2)], start: 1000, end: 16000 });
  const result = sign({ duel, room: 2, hits: [5, 3], exp: 9000 }, 'teamstrike');
  assert.deepEqual(openTeamStrikeResult(secret, result, 8000), { duel, room: 2, hits: [5, 3] });
  assert.equal(openTeamStrikeResult(secret, result, 9000), null, 'expired');
  assert.equal(openTeamStrikeResult(secret, sign({ duel, room: 2, hits: [5, 3], exp: 9000 }, 'strike'), 8000), null, 'wrong kind');
  assert.equal(openTeamStrikeResult('other', result, 8000), null, 'wrong secret');
});
