import test from 'node:test';
import assert from 'node:assert/strict';
import { BAKE_MAX, bakeScale, bakedTransform, checkBake, resetBake, seenRect } from '../lib/space/zoom.ts';

const at = (css, bake, x, y) => { const [, tx, ty, k] = css.match(/translate3d\(([-\d.]+)px, ([-\d.]+)px, 0\) scale\(([\d.]+)\)/).map(Number); return [bake * (tx + k * x), bake * (ty + k * y)]; };

test('아이폰 변환: 판을 줄여 둔 크기가 달라도 보이는 자리와 크기는 translate + scale 과 같다', () => {
  for (const [z, bake] of [[0.546, 0.546], [1.56, 0.546], [0.3, 0.546], [0.16, 0.2]]) for (const [x, y] of [[0, 0], [2400, 1300], [4700, 3500]]) {
    const [a, b] = at(bakedTransform(-820.5, -410.25, z, bake), bake, x, y);
    assert.ok(Math.abs(a - (x * z - 820.5)) < 0.2 && Math.abs(b - (y * z - 410.25)) < 0.2, `${z} ${bake} ${a} ${b}`);
  }
});

test('그려 둘 넓이는 어느 배율에서도 화면의 3배를 넘지 않는다', () => {
  // WebKit이 그려 두는 넓이 = 보이는 땅(화면 / z)을 판 크기(bake)로 옮긴 것
  let bake = 0, most = 0;
  for (let i = 0; i <= 200; i++) { const z = 1.56 - i * 0.007; bake = bakeScale(bake, z, false); most = Math.max(most, (bake / z) ** 2); }
  assert.ok(most <= 3, String(most));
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

test('자리를 zoom으로 나눠 알려 주는 브라우저도, 그대로 알려 주는 브라우저도 화면 자리로 되돌린다', () => {
  const real = { left: -820, top: -410, width: 2948, height: 1966 }, want = { left: -820, width: 2948 }, el = (k) => ({ getBoundingClientRect: () => ({ left: real.left / k, top: real.top / k, width: real.width / k, height: real.height / k }) });
  for (const k of [1, 0.546]) { assert.equal(checkBake(el(k).getBoundingClientRect(), want, 0.546), true); const r = seenRect(el(k)); assert.ok(Math.abs(r.left + 820) < 0.01 && Math.abs(r.bottom - 1556) < 0.01); }
  assert.equal(checkBake({ left: -1500, width: 2948 }, want, 0.546), false); // 어긋나면 이 방법을 쓰지 않는다
  assert.equal(checkBake({ left: -820, width: 1000 }, want, 0.546), 'wait'); // 존이 바뀌는 중
  resetBake(); assert.equal(seenRect(el(1)).left, -820);
});
