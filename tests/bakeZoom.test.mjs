import test from 'node:test';
import assert from 'node:assert/strict';
import { BAKE_MAX, bakeScale, bakedTransform } from '../lib/space/zoom.ts';

const at = (css, x, y) => { const m = css.match(/\(([^)]+)\)/)[1].split(',').map(Number); const w = m[3] * x + m[7] * y + m[15]; return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w]; };

test('아이폰 변환: 그려 둔 배율이 달라도 보이는 자리와 크기는 translate + scale 과 같다', () => {
  for (const [z, bake] of [[0.546, 0.546], [1.56, 0.546], [0.3, 0.546], [0.16, 0.2]]) for (const [x, y] of [[0, 0], [2400, 1300], [4700, 3500]]) {
    const [a, b] = at(bakedTransform(-820.5, -410.25, z, bake), x, y);
    assert.ok(Math.abs(a - (x * z - 820.5)) < 0.2 && Math.abs(b - (y * z - 410.25)) < 0.2, `${z} ${bake} ${a} ${b}`);
  }
});

test('벌리는 동안에는 다시 그리지 않고, 멈추면 한 번만 그린다', () => {
  let bake = bakeScale(0, 0.546, false), n = 0;
  for (let i = 1; i <= 90; i++) { const next = bakeScale(bake, 0.546 + i * 0.011, false); if (next !== bake) n++; bake = next; }
  assert.equal(n, 0);
  assert.equal(bakeScale(bake, 1.536, true), BAKE_MAX);
  assert.equal(bakeScale(bakeScale(bake, 1.536, true), 1.536, true), BAKE_MAX);
});

test('끝까지 줄이는 동안에도 다시 그리는 횟수는 손에 꼽는다', () => {
  let bake = 1, n = 0;
  for (let i = 0; i <= 90; i++) { const next = bakeScale(bake, 1.56 - i * 0.0155, false); if (next !== bake) n++; bake = next; }
  assert.ok(n >= 1 && n <= 4, String(n));
});
