import test from 'node:test';
import assert from 'node:assert/strict';
import { orderPrompts, parsePromptCards } from '../lib/azit/cards.ts';

const raw = [
  { code: 'p2612281', date: '2026-12-28', art: '/art/prompt-2026-12-28-1.webp', sample: { kind: 'image', image: '/samples/2026-12-28-1.webp', href: '/samples/2026-12-28-1.webp' } },
  { code: 'p2612282', date: '2026-12-28', sample: { kind: 'text', href: '/samples/2026-12-28-2/' } },
  { code: 'p2612285', date: '2026-12-28', pick: true },
  { code: 'p26123110', date: '2026-12-31' }, { code: 'p2612312', date: '2026-12-31', needs: '사진 없이' },
];
test('이달의 추천이 맨 위, 나머지는 최근순, 아지트에 없는 차시는 맨 뒤', () => {
  const codes = ['p2612281', 'p2612282', 'p2612285', 'p26123110', 'p2612312', null, 'py03'];
  const out = orderPrompts(codes.map((short_code, i) => ({ number: i + 1, short_code })), parsePromptCards(raw)).map((l) => l.short_code);
  assert.deepEqual(out, ['p2612285', 'p2612312', 'p26123110', 'p2612281', 'p2612282', 'py03', null]);
});
test('아지트 안의 그림과 주소만 받는다', () => {
  const m = parsePromptCards(raw);
  assert.equal(m.get('p2612281').sample.image, 'https://azit.yuniq-coding.shop/samples/2026-12-28-1.webp');
  assert.equal(m.get('p2612282').sample.image, null);
  const bad = parsePromptCards([{ code: 'p2612281', date: '2026-12-28', art: 'https://evil.test/a.webp', sample: { kind: 'image', image: '//evil.test/a.webp', href: 'javascript:alert(1)' } },
    { code: '../x', date: '2026-12-28' }, { code: 'p2612282', date: 'x' }, null, 3]);
  assert.equal(bad.size, 1); assert.equal(bad.get('p2612281').art, null); assert.equal(bad.get('p2612281').sample, null);
  assert.equal(parsePromptCards({ a: 1 }).size, 0);
});
