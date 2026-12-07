import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { STRIKE_MS, STRIKE_WAIT, newStrike, strikeFoe, strikeHit, strikeResult } from '../chat-server/strike.mjs';
import { hitsInOrder, openStrikeToken } from '../lib/duel/strike.ts';
import { spaceId } from '../lib/space/oxToken.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const SECRET = 'test-secret';
const sign = (body) => { const data = Buffer.from(JSON.stringify(body)).toString('base64url'); return `${data}.${createHmac('sha256', SECRET).update(`space:strike:${data}`).digest('base64url')}`; };

test('타격 대결: 카운트다운 뒤 10초 동안 상대에게 닿은 치기만 센다', () => {
  const f = newStrike({ a: 'A', b: 'B', aid: 'ia', bid: 'ib' }, 0);
  assert.equal(strikeFoe(f, 'A', STRIKE_WAIT - 1), null);
  assert.equal(strikeFoe(f, 'A', STRIKE_WAIT), 'B');
  assert.equal(strikeHit(f, 'A', 'B', STRIKE_WAIT + 10), true);
  assert.equal(strikeHit(f, 'A', 'C', STRIKE_WAIT + 20), false);
  assert.equal(strikeHit(f, 'A', null, STRIKE_WAIT + 30), false);
  assert.equal(strikeHit(f, 'B', 'A', STRIKE_WAIT + STRIKE_MS + 1), false);
  strikeHit(f, 'B', 'A', STRIKE_WAIT + 40);
  strikeHit(f, 'A', 'B', STRIKE_WAIT + 50);
  const r = strikeResult(f, 'd1', 100);
  assert.equal(r.win, 'A');
  assert.deepEqual(r.body.hits, [2, 1]);
  assert.deepEqual(r.body.ids, ['ia', 'ib']);
});

test('타격 결과 표: 서명·만료·당사자를 확인하고 p1·p2 순서로 맞춘다', () => {
  const u1 = '11111111-1111-1111-1111-111111111111', u2 = '22222222-2222-2222-2222-222222222222';
  const ids = [spaceId(SECRET, u2), spaceId(SECRET, u1)];
  const tok = sign({ duel: 'd1', ids, hits: [7, 3], exp: Date.now() + 60000 });
  const t = openStrikeToken(SECRET, tok, u1);
  assert.ok(t);
  assert.deepEqual(hitsInOrder(SECRET, t, u1, u2), [3, 7]);
  assert.equal(openStrikeToken(SECRET, tok, '33333333-3333-3333-3333-333333333333'), null);
  assert.equal(openStrikeToken(SECRET, tok.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')), u1), null);
  assert.equal(openStrikeToken(SECRET, sign({ duel: 'd1', ids, hits: [7, 3], exp: Date.now() - 1 }), u1), null);
  assert.equal(openStrikeToken(SECRET, sign({ duel: 'd1', ids, hits: [700, 3], exp: Date.now() + 60000 }), u1), null);
});

test('타격 대결: 마을 서버 연결·이미지·화면이 이어져 있다', () => {
  const server = read('chat-server/space.mjs');
  assert.match(server, /m\.strike === true \? newStrike/);
  assert.match(server, /oxSign\('strike', body\)/);
  assert.match(server, /!f\.strike\) endFight/);
  assert.match(read('chat-server/Dockerfile'), /strike\.mjs/);
  const dialog = read('components/space/DuelDialog.tsx');
  assert.match(dialog, /🥊 타격/);
  assert.match(dialog, /대결왕 순위에는 들어가지 않아요/);
  assert.match(read('app/api/space/[action]/route.ts'), /client\.rpc\('duel_create_strike'/);
});
