import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { openGuestToken } from '../lib/space/guestToken.ts';
import { spaceId } from '../lib/space/oxToken.ts';

const secret = 's'.repeat(40), user = '11111111-1111-4111-8111-111111111111';
const make = (body, kind = 'guest', key = secret) => { const d = Buffer.from(JSON.stringify(body)).toString('base64url'); return `${d}.${createHmac('sha256', key).update(`space:${kind}:${d}`).digest('base64url')}`; };
const good = { id: spaceId(secret, user), zone: 'golmok', exp: Date.now() + 60000 };

test('초대 손님 표(GAME-281): 본인 · 만료 전 · 문제를 막는 존만', () => {
  assert.equal(openGuestToken(secret, make(good), user), 'golmok');
  assert.equal(openGuestToken(secret, make({ ...good, zone: 'office' }), user), null);
  assert.equal(openGuestToken(secret, make({ ...good, exp: Date.now() - 1 }), user), null);
  assert.equal(openGuestToken(secret, make(good), '22222222-2222-4222-8222-222222222222'), null);
  assert.equal(openGuestToken(secret, make(good, 'drawpick'), user), null, '다른 종류의 표는 안 통한다');
  assert.equal(openGuestToken(secret, make(good, 'guest', 'x'.repeat(40)), user), null);
  assert.equal(openGuestToken(secret, null, user), null);
});
