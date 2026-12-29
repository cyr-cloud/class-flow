import test from 'node:test';
import assert from 'node:assert/strict';
import { activeStar, moveBoost, shareEffect, spiritEffect, SPIRIT_EFFECTS } from '../lib/space/spiritBlessing.ts';

const now = Date.parse('2026-12-29T12:00:00Z');
const offer = (o) => ({ element: null, revision: 0, balance: 0, firstCost: 0, changeCost: 0, ...o });
test('가호 ★: 가진 것과 받은 것 중 센 쪽, 지난 것은 세지 않는다', () => {
  assert.equal(activeStar(null, 'fire', now), 0);
  assert.equal(activeStar(offer({ element: 'fire' }), 'fire', now), 1);
  assert.equal(activeStar(offer({ element: 'fire', stars: 3 }), 'fire', now), 3);
  assert.equal(activeStar(offer({ element: 'fire', stars: 3 }), 'wood', now), 0);
  const r = (stars, h) => ({ element: 'wood', stars, from: 'a', expiresAt: new Date(now + h * 3600e3).toISOString() });
  assert.equal(activeStar(offer({ element: 'fire', received: [r(2, 1), r(3, -1)] }), 'wood', now), 2);
  assert.equal(activeStar(offer({ element: 'fire', stars: 3, preview: 'wood' }), 'wood', now), 1);
});
test('불의 가호: 10 · 15 · 20%, 마을 서버 한도 1.4배를 넘지 않는다', () => {
  assert.deepEqual([0, 1, 2, 3].map((s) => moveBoost(1, s)), [1, 1.1, 1.15, 1.2]);
  for (const s of [0, 1, 2, 3]) assert.ok(moveBoost(1.2, s) < 1.4);
});
test('효과 글은 ★마다 다르고 나눔 글도 같다', () => {
  for (const e of Object.keys(SPIRIT_EFFECTS)) {
    assert.equal(new Set([1, 2, 3].map((s) => spiritEffect(e, s))).size, 3);
    assert.ok(shareEffect(e, 3).endsWith(spiritEffect(e, 3)));
  }
});
