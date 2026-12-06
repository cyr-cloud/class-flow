import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import { verifyLucky } from './screen.mjs';

// GAME-94: 사이트(lib/space/video.ts luckyTicket)와 같은 방식으로 서명한 표만 받는다
const secret = 'local-test-only-secret-'.repeat(3);
const idOf = (u) => createHash('sha256').update(`${secret}:space:${u}`).digest('hex');
const sign = (d, s = secret) => { const data = Buffer.from(JSON.stringify(d)).toString('base64url'); return `${data}.${createHmac('sha256', s).update(`lucky:${data}`).digest('base64url')}`; };

test('전설 축하 표: 본인 것·기한 안·서명이 맞을 때만 받는다', () => {
  const t = Date.now(), d = { id: idOf('u1'), char: '오르', exp: t + 120000, n: 'abc123' };
  assert.deepEqual(verifyLucky(sign(d), secret, idOf('u1'), t), { char: '오르', n: 'abc123', exp: d.exp });
  assert.throws(() => verifyLucky(sign(d), secret, idOf('u2'), t), /올바르지/);
  assert.throws(() => verifyLucky(sign(d, 'other-secret-'.repeat(4)), secret, idOf('u1'), t), /올바르지/);
  assert.throws(() => verifyLucky(sign({ ...d, exp: t - 1 }), secret, idOf('u1'), t), /올바르지/);
  assert.throws(() => verifyLucky(sign({ ...d, char: 'x'.repeat(31) }), secret, idOf('u1'), t), /올바르지/);
  assert.throws(() => verifyLucky('a.b.c', secret, idOf('u1'), t), /올바르지/);
});
