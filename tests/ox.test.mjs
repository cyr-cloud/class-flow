import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { openOxToken, signOxAnswer, signOxQuestion, spaceId } from '../lib/space/oxToken.ts';
import { OX_TOPICS, OX_ZONES, THRONE_SEAT, oxSideAt } from '../lib/space/ox.ts';
import { MEDIEVAL } from '../lib/space/medieval.ts';
import * as server from '../chat-server/space.mjs';

const secret = 'x'.repeat(40);
// 마을 서버의 oxSign과 같은 방식
const sign = (kind, body) => { const data = Buffer.from(JSON.stringify(body)).toString('base64url'); return `${data}.${createHmac('sha256', secret).update(`space:${kind}:${data}`).digest('base64url')}`; };

test('OX 값이 마을 서버와 같다', () => {
  assert.deepEqual(OX_ZONES, server.OX_ZONES);
  assert.deepEqual(THRONE_SEAT, server.THRONE_SEAT);
  assert.deepEqual(OX_TOPICS, server.OX_TOPICS);
  assert.equal(oxSideAt(2000, 3200), 'O'); assert.equal(oxSideAt(3000, 3200), 'X'); assert.equal(oxSideAt(2690, 3200), 'O'); assert.equal(oxSideAt(2710, 3200), 'X'); assert.equal(oxSideAt(2700, 2950), ''); assert.equal(oxSideAt(1800, 3200), '');
});

test('OX 구역은 중세 왕국에서 걸어 들어갈 수 있다', () => {
  for (const k of ['O', 'X']) {
    const z = OX_ZONES[k];
    assert.ok(MEDIEVAL.walkable({ x: (z.left + z.right) / 2, y: (z.top + z.bottom) / 2 }), `${k} 가운데`);
  }
});

test('OX 표: 서명·주인·만료를 본다', () => {
  const round = randomUUID(), user = randomUUID();
  const good = sign('oxking', { id: spaceId(secret, user), round, category: 'python', exp: Date.now() + 10000 });
  assert.equal(openOxToken(secret, 'oxking', good, user)?.category, 'python');
  assert.equal(openOxToken(secret, 'oxside', good, user), null, '다른 종류 표');
  assert.equal(openOxToken(secret, 'oxking', good, randomUUID()), null, '남의 표');
  assert.equal(openOxToken('y'.repeat(40), 'oxking', good, user), null, '다른 비밀값');
  assert.equal(openOxToken(secret, 'oxking', sign('oxking', { id: spaceId(secret, user), round, exp: Date.now() - 1 }), user), null, '만료');
  assert.equal(openOxToken(secret, 'oxking', good.replace(/^./, 'A'), user), null, '바뀐 내용');
  assert.notEqual(signOxQuestion(secret, round, 20, 'a'), signOxQuestion(secret, round, 20, 'b'));
  assert.equal(signOxAnswer(secret, round, 'O'), createHmac('sha256', secret).update(`space:oxa:${round}:O`).digest('base64url'));
});
